using System;
using UnityEngine;
using TableTennisAAA.Physics;
using TableTennisAAA.Equipment;

namespace TableTennisAAA.Gameplay
{
    public enum TimingGrade
    {
        Perfect,
        Good,
        LateOrEarly,
        Miss
    }

    [Serializable]
    public struct ShotExecutionResult
    {
        public TimingGrade Grade;
        public float Accuracy01; // 1.0 = dead center timing, 0.0 = edge of OK window
        public bool SpinReadCorrect;
        public ShotKind ExecutedShot;
        public Vector3 LaunchVelocity;
        public Vector3 SpinRps;
        public float HitStopSeconds;
    }

    /// <summary>
    /// Evaluates player swing timing against incoming spin (Drive/Cut/Float/Side/Knuckle),
    /// applies the web prototype's continuous accuracy payoff and spin-misread penalty
    /// (MISREAD_PERFECT = 0.45), and produces physics launch parameters scaled by equipped gear.
    /// </summary>
    public class TimingShotController : MonoBehaviour
    {
        [Header("Prototype Timing Constants")]
        [SerializeField] private float misreadPerfectFactor = 0.45f;
        [SerializeField] private float perfectWindowScale = 1.68f; // WIN_PERF
        [SerializeField] private float okWindowScale = 2.05f;      // WIN_OK
        [SerializeField] private float hitStopPerfectSec = 0.036f;

        [Header("References")]
        [SerializeField] private TableTennisPhysics ballPhysics;

        public event Action<ShotExecutionResult> OnShotExecuted;

        /// <summary>
        /// Evaluates a player stroke triggered at timeErrorSec relative to ideal impact time.
        /// aimX in [-1, 1] maps across opponent table width; depth01 in [0, 1] maps short->deep.
        /// </summary>
        public ShotExecutionResult ExecutePlayerShot(
            ShotKind incomingKind,
            ShotKind chosenResponse,
            float timeErrorSec,
            float aimX,
            float depth01,
            bool overdriveActive,
            AssembledRacketStats racket,
            int hitterSide = 0)
        {
            (float basePerf, float baseOk) = GetBaseWindow(incomingKind, chosenResponse);

            bool spinReadCorrect = IsResponseMatchedToSpin(incomingKind, chosenResponse);
            float controlBonus = Mathf.Lerp(0.88f, 1.16f, Mathf.Clamp01(racket.EffectiveControl / 10f));

            float perfWindow = basePerf * perfectWindowScale * controlBonus * (spinReadCorrect ? 1f : misreadPerfectFactor);
            float okWindow = baseOk * okWindowScale * controlBonus;

            float absErr = Mathf.Abs(timeErrorSec);
            TimingGrade grade;
            float accuracy01;

            if (absErr <= perfWindow)
            {
                grade = TimingGrade.Perfect;
                accuracy01 = Mathf.Lerp(1f, 0.78f, absErr / Mathf.Max(0.001f, perfWindow));
            }
            else if (absErr <= okWindow)
            {
                grade = TimingGrade.Good;
                accuracy01 = Mathf.Lerp(0.75f, 0.25f, (absErr - perfWindow) / Mathf.Max(0.001f, okWindow - perfWindow));
            }
            else if (absErr <= okWindow * 1.28f)
            {
                grade = TimingGrade.LateOrEarly;
                accuracy01 = 0.12f;
            }
            else
            {
                var missResult = new ShotExecutionResult
                {
                    Grade = TimingGrade.Miss,
                    Accuracy01 = 0f,
                    SpinReadCorrect = spinReadCorrect,
                    ExecutedShot = chosenResponse
                };
                OnShotExecuted?.Invoke(missResult);
                return missResult;
            }

            // Continuous accuracy payoff: loose timing biases return safely toward center,
            // while sharp timing unlocks extreme corners, pro speed, and heavy spin.
            float cornerAuthority = Mathf.Lerp(0.38f, 0.94f, accuracy01);
            float targetX = Mathf.Clamp(aimX, -1f, 1f) * (TableTennisPhysics.HalfWidth * 0.88f) * cornerAuthority;

            float targetSignZ = hitterSide == 0 ? -1f : 1f;
            float minZ = chosenResponse == ShotKind.Cut ? 0.34f : 0.62f;
            float maxZ = TableTennisPhysics.HalfLength - 0.14f;
            float targetZ = targetSignZ * Mathf.Lerp(minZ, maxZ, Mathf.Clamp01(depth01));
            Vector3 targetPoint = new Vector3(targetX, TableTennisPhysics.TableHeight + TableTennisPhysics.BallRadius, targetZ);

            float speedFactor = Mathf.Lerp(0.84f, 1.18f, Mathf.Clamp01(racket.EffectiveSpeed / 10f));
            float spinFactor = Mathf.Lerp(0.70f, 1.25f, Mathf.Clamp01(racket.EffectiveSpin / 10f));
            if (overdriveActive)
            {
                speedFactor *= 1.14f;
                spinFactor *= 1.18f;
            }

            float baseFlight = chosenResponse switch
            {
                ShotKind.Smash => 0.31f,
                ShotKind.Flick => 0.38f,
                ShotKind.Drive => 0.44f,
                ShotKind.Cut => 0.64f,
                _ => 0.52f
            };
            float flightTime = Mathf.Clamp(baseFlight / (speedFactor * Mathf.Lerp(0.85f, 1.08f, accuracy01)), 0.24f, 0.85f);

            Vector3 spinRps = ComputeShotSpin(chosenResponse, accuracy01, spinFactor, aimX);
            Vector3 origin = ballPhysics != null ? ballPhysics.State.Position : new Vector3(0f, 0.92f, hitterSide == 0 ? 1.45f : -1.45f);
            Vector3 launchVel = ballPhysics != null
                ? ballPhysics.SolveLaunchVelocity(origin, targetPoint, spinRps, flightTime)
                : Vector3.forward * (targetSignZ * 9.5f);

            if (ballPhysics != null)
            {
                ballPhysics.LaunchShot(origin, launchVel, spinRps, chosenResponse, hitterSide);
            }

            var result = new ShotExecutionResult
            {
                Grade = grade,
                Accuracy01 = accuracy01,
                SpinReadCorrect = spinReadCorrect,
                ExecutedShot = chosenResponse,
                LaunchVelocity = launchVel,
                SpinRps = spinRps,
                HitStopSeconds = (grade == TimingGrade.Perfect && (chosenResponse == ShotKind.Drive || chosenResponse == ShotKind.Smash))
                    ? hitStopPerfectSec
                    : 0f
            };

            OnShotExecuted?.Invoke(result);
            return result;
        }

        private static (float perf, float ok) GetBaseWindow(ShotKind incoming, ShotKind response)
        {
            bool isCutResp = response == ShotKind.Cut;
            return incoming switch
            {
                ShotKind.Drive => isCutResp ? (0.038f, 0.130f) : (0.028f, 0.090f),
                ShotKind.Cut => isCutResp ? (0.042f, 0.140f) : (0.034f, 0.110f),
                ShotKind.Float => isCutResp ? (0.055f, 0.160f) : (0.050f, 0.150f),
                ShotKind.SideServe => isCutResp ? (0.036f, 0.130f) : (0.026f, 0.100f),
                ShotKind.KnuckleServe => isCutResp ? (0.034f, 0.130f) : (0.036f, 0.120f),
                _ => (0.032f, 0.110f)
            };
        }

        private static bool IsResponseMatchedToSpin(ShotKind incoming, ShotKind response)
        {
            if (incoming == ShotKind.Float) return true;
            if (incoming == ShotKind.Cut) return response == ShotKind.Drive || response == ShotKind.Flick || response == ShotKind.Cut;
            if (incoming == ShotKind.KnuckleServe) return response == ShotKind.Drive || response == ShotKind.Flick;
            return true;
        }

        private static Vector3 ComputeShotSpin(ShotKind shot, float accuracy01, float spinFactor, float aimX)
        {
            float q = Mathf.Lerp(0.55f, 1.0f, accuracy01) * spinFactor;
            return shot switch
            {
                ShotKind.Drive => new Vector3(58f * q, aimX * 14f * q, 0f),
                ShotKind.Flick => new Vector3(42f * q, aimX * 26f * q, 0f),
                ShotKind.Cut => new Vector3(-48f * q, aimX * 8f * q, 0f),
                ShotKind.Smash => new Vector3(24f * q, aimX * 6f, 0f),
                ShotKind.SideServe => new Vector3(-12f * q, Mathf.Sign(aimX == 0f ? 1f : aimX) * 44f * q, 0f),
                ShotKind.KnuckleServe => new Vector3(3f, aimX * 4f, 0f),
                _ => Vector3.zero
            };
        }
    }
}
