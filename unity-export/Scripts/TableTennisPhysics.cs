using System;
using UnityEngine;

namespace TableTennisAAA.Physics
{
    public enum ShotKind
    {
        Drive,
        Cut,
        Float,
        SideServe,
        KnuckleServe,
        Flick,
        Smash
    }

    [Serializable]
    public struct BallFlightState
    {
        public Vector3 Position;
        public Vector3 Velocity;
        /// <summary>
        /// Spin vector in revolutions per second:
        /// X = Topspin (+) / Backspin (-),
        /// Y = Sidespin (+ right / - left),
        /// Z = Corkscrew spin.
        /// </summary>
        public Vector3 SpinRps;
        public ShotKind Kind;
        public int LastHitterSide; // 0 = Player 1 (+Z), 1 = Player 2 (-Z)
        public int BouncesOnTargetHalf;
        public bool Active;
    }

    /// <summary>
    /// Deterministic sub-stepped 3D table tennis physics implementing ITTF dimensions,
    /// aerodynamic drag, Magnus curve, spin-coupled table bounce kick, and net deflection.
    /// Mirrors the core tuning constants from the web prototype (TL=2.74, TW=1.525, TH=0.76).
    /// </summary>
    public class TableTennisPhysics : MonoBehaviour
    {
        [Header("ITTF Table & Ball Constants (meters)")]
        public const float TableLength = 2.74f;
        public const float TableWidth = 1.525f;
        public const float TableHeight = 0.76f;
        public const float NetHeight = 0.1525f;
        public const float NetTopY = TableHeight + NetHeight;
        public const float HalfLength = TableLength * 0.5f;
        public const float HalfWidth = TableWidth * 0.5f;
        public const float BallRadius = 0.02f;

        [Header("Aerodynamics & Surface Tuning")]
        [SerializeField] private float gravity = 9.81f;
        [SerializeField] private float airDragCoeff = 0.145f;
        [SerializeField] private float magnusCoeff = 0.036f;
        [SerializeField] private float spinDecayPerSec = 0.18f;
        [SerializeField] private float tableRestitution = 0.875f;
        [SerializeField] private float tableFrictionKick = 0.032f;
        [SerializeField] private float proPaceScale = 1.18f; // Matches GAME_SPD=1.18

        [Header("Simulation Precision")]
        [SerializeField] private int subStepsPerFixedUpdate = 4;

        public BallFlightState State;

        public event Action<Vector3, int> OnTableBounce; // point, tableHalf (0 = +Z, 1 = -Z)
        public event Action<Vector3, bool> OnNetTouch;   // point, clearedOverNet
        public event Action<Vector3> OnFloorBounce;

        private void FixedUpdate()
        {
            if (!State.Active) return;

            float totalDt = Time.fixedDeltaTime * proPaceScale;
            float dt = totalDt / Mathf.Max(1, subStepsPerFixedUpdate);

            for (int i = 0; i < subStepsPerFixedUpdate; i++)
            {
                Step(dt);
                if (!State.Active) break;
            }

            transform.position = State.Position;
        }

        public void LaunchShot(Vector3 origin, Vector3 velocity, Vector3 spinRps, ShotKind kind, int hitterSide)
        {
            State = new BallFlightState
            {
                Position = origin,
                Velocity = velocity,
                SpinRps = spinRps,
                Kind = kind,
                LastHitterSide = hitterSide,
                BouncesOnTargetHalf = 0,
                Active = true
            };
            transform.position = origin;
        }

        private void Step(float dt)
        {
            Vector3 prevPos = State.Position;

            // 1. Gravity + quadratic air drag + Magnus acceleration (omega x v)
            float speed = State.Velocity.magnitude;
            Vector3 dragAcc = -airDragCoeff * speed * State.Velocity;

            // Convert RPS spin vector into angular direction matching court axes
            Vector3 omega = State.SpinRps * (2f * Mathf.PI);
            Vector3 magnusAcc = Vector3.Cross(omega, State.Velocity) * (magnusCoeff / (2f * Mathf.PI));

            Vector3 accel = new Vector3(0f, -gravity, 0f) + dragAcc + magnusAcc;
            State.Velocity += accel * dt;
            State.Position += State.Velocity * dt;
            State.SpinRps *= Mathf.Max(0f, 1f - spinDecayPerSec * dt);

            // 2. Net plane intersection check (z = 0)
            if ((prevPos.z > 0f && State.Position.z <= 0f) || (prevPos.z < 0f && State.Position.z >= 0f))
            {
                float t = Mathf.InverseLerp(prevPos.z, State.Position.z, 0f);
                Vector3 crossPt = Vector3.Lerp(prevPos, State.Position, t);
                if (Mathf.Abs(crossPt.x) <= HalfWidth + 0.1525f && crossPt.y - BallRadius <= NetTopY)
                {
                    bool grazedTop = crossPt.y >= NetTopY - 0.032f;
                    if (grazedTop)
                    {
                        // Net cord: damp forward velocity, add unpredictable upward pop
                        State.Velocity.z *= 0.56f;
                        State.Velocity.y = Mathf.Max(State.Velocity.y * 0.45f, 1.05f);
                        State.SpinRps *= 0.65f;
                        OnNetTouch?.Invoke(crossPt, true);
                    }
                    else
                    {
                        // Caught in net mesh
                        State.Velocity.z *= -0.18f;
                        State.Velocity.x *= 0.35f;
                        State.Velocity.y *= 0.25f;
                        OnNetTouch?.Invoke(crossPt, false);
                    }
                }
            }

            // 3. Table surface collision check (y = TableHeight + BallRadius)
            float surfaceY = TableHeight + BallRadius;
            if (prevPos.y >= surfaceY && State.Position.y < surfaceY && State.Velocity.y < 0f)
            {
                float t = Mathf.InverseLerp(prevPos.y, State.Position.y, surfaceY);
                Vector3 hitPt = Vector3.Lerp(prevPos, State.Position, t);

                bool onTableX = Mathf.Abs(hitPt.x) <= HalfWidth + BallRadius;
                bool onTableZ = Mathf.Abs(hitPt.z) <= HalfLength + BallRadius;

                if (onTableX && onTableZ)
                {
                    State.Position = new Vector3(hitPt.x, surfaceY, hitPt.z);

                    // Topspin kicks forward and lowers bounce angle; backspin checks up and slows forward travel
                    float dirZ = Mathf.Sign(State.Velocity.z);
                    float topspin = State.SpinRps.x;
                    float sidespin = State.SpinRps.y;

                    float bounceRestitution = Mathf.Clamp(tableRestitution - topspin * 0.0012f, 0.76f, 0.92f);
                    State.Velocity.y = -State.Velocity.y * bounceRestitution;
                    State.Velocity.z += dirZ * topspin * tableFrictionKick;
                    State.Velocity.x += sidespin * (tableFrictionKick * 0.85f);

                    // Table friction transfers part of spin into linear velocity
                    State.SpinRps *= 0.82f;

                    int bounceHalf = hitPt.z >= 0f ? 0 : 1;
                    if (bounceHalf != State.LastHitterSide)
                    {
                        State.BouncesOnTargetHalf++;
                    }
                    OnTableBounce?.Invoke(hitPt, bounceHalf);
                }
            }

            // 4. Arena floor collision (y = BallRadius)
            if (State.Position.y <= BallRadius && State.Velocity.y < 0f)
            {
                State.Position.y = BallRadius;
                State.Velocity.y = -State.Velocity.y * 0.62f;
                State.Velocity.x *= 0.82f;
                State.Velocity.z *= 0.82f;
                OnFloorBounce?.Invoke(State.Position);

                if (State.Velocity.sqrMagnitude < 0.25f)
                {
                    State.Active = false;
                }
            }
        }

        /// <summary>
        /// Analytic solver for computing an initial launch velocity that lands on a desired
        /// target table coordinate within flightDuration seconds while accounting for gravity
        /// and approximate Magnus vertical drift.
        /// </summary>
        public Vector3 SolveLaunchVelocity(Vector3 origin, Vector3 targetPoint, Vector3 spinRps, float flightDuration)
        {
            float t = Mathf.Max(0.18f, flightDuration);
            float magnusLiftEst = -spinRps.x * 0.028f; // Topspin dips downward; backspin floats upward
            float effGravity = gravity - magnusLiftEst;

            float vx = (targetPoint.x - origin.x) / t;
            float vz = (targetPoint.z - origin.z) / t;
            float vy = (targetPoint.y - origin.y + 0.5f * effGravity * t * t) / t;

            // Compensate slightly for air drag across court distance
            return new Vector3(vx * 1.07f, vy * 1.02f, vz * 1.07f);
        }
    }
}
