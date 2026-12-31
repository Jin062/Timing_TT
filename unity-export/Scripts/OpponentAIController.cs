using System;
using UnityEngine;
using TableTennisAAA.Physics;

namespace TableTennisAAA.AI
{
    public enum PlaystyleArchetype
    {
        Looper,   // 양핸드 루퍼 (heavy topspin & sidespin rallies)
        Chopper,  // 롱핌플 수비 (deep chop + short push traps)
        Pips,     // 숏핌플 속공 (fast flat blocks & corner punches)
        Tricky,   // 변칙·안티 (spin disruption & chop blocks)
        JPen,     // 일펜 포핸드 (forehand pivot dominance)
        Server    // 서브·3구 마술사 (deceptive short serves + 3rd-ball kill)
    }

    [Serializable]
    public struct OpponentProfile
    {
        public string DisplayName;
        public PlaystyleArchetype Style;
        [Range(1, 10)] public int DifficultyLevel;
        public float SpinMultiplier;
        public float PowerTendency;
        public float CornerBias;
        public float ShortServeRate;
        public float PaceFactor;
        public float BackhandPivotBias; // Negative = steps around to favor Forehand (e.g. J-Pen -0.62)
    }

    public struct PlannedAIReturn
    {
        public ShotKind ShotKind;
        public Vector3 TargetTablePoint;
        public Vector3 SpinRps;
        public float FlightDuration;
        public float AnticipationFootworkX;
        public bool IntentionalError;
    }

    /// <summary>
    /// Tactical AI opponent matching the 6 real playstyle archetypes from the web prototype.
    /// Separates footwork anticipation from stroke selection so Animation Rigging / Motion Matching
    /// moves the lower body into stance before upper-body swing contact.
    /// </summary>
    public class OpponentAIController : MonoBehaviour
    {
        [SerializeField] private OpponentProfile profile = CreatePreset(PlaystyleArchetype.Looper, 5);
        [SerializeField] private TableTennisPhysics ballPhysics;

        public OpponentProfile Profile => profile;

        public void SetProfile(PlaystyleArchetype archetype, int difficultyLevel)
        {
            profile = CreatePreset(archetype, Mathf.Clamp(difficultyLevel, 1, 10));
        }

        public static OpponentProfile CreatePreset(PlaystyleArchetype style, int level)
        {
            return style switch
            {
                PlaystyleArchetype.Looper => new OpponentProfile
                {
                    DisplayName = "양핸드 루퍼",
                    Style = style,
                    DifficultyLevel = level,
                    SpinMultiplier = 1.14f,
                    PowerTendency = 0.38f,
                    CornerBias = 0.36f,
                    ShortServeRate = 0.48f,
                    PaceFactor = 1.0f,
                    BackhandPivotBias = 0f
                },
                PlaystyleArchetype.Chopper => new OpponentProfile
                {
                    DisplayName = "롱핌플 수비",
                    Style = style,
                    DifficultyLevel = level,
                    SpinMultiplier = 1.12f,
                    PowerTendency = 0.16f,
                    CornerBias = 0.30f,
                    ShortServeRate = 0.40f,
                    PaceFactor = 1.08f,
                    BackhandPivotBias = 0f
                },
                PlaystyleArchetype.Pips => new OpponentProfile
                {
                    DisplayName = "숏핌플 속공",
                    Style = style,
                    DifficultyLevel = level,
                    SpinMultiplier = 0.78f,
                    PowerTendency = 0.35f,
                    CornerBias = 0.45f,
                    ShortServeRate = 0.42f,
                    PaceFactor = 0.95f,
                    BackhandPivotBias = -0.12f
                },
                PlaystyleArchetype.Tricky => new OpponentProfile
                {
                    DisplayName = "변칙·안티",
                    Style = style,
                    DifficultyLevel = level,
                    SpinMultiplier = 0.92f,
                    PowerTendency = 0.20f,
                    CornerBias = 0.45f,
                    ShortServeRate = 0.60f,
                    PaceFactor = 1.02f,
                    BackhandPivotBias = 0f
                },
                PlaystyleArchetype.JPen => new OpponentProfile
                {
                    DisplayName = "일펜 포핸드",
                    Style = style,
                    DifficultyLevel = level,
                    SpinMultiplier = 1.08f,
                    PowerTendency = 0.48f,
                    CornerBias = 0.35f,
                    ShortServeRate = 0.44f,
                    PaceFactor = 0.98f,
                    BackhandPivotBias = -0.62f
                },
                PlaystyleArchetype.Server => new OpponentProfile
                {
                    DisplayName = "서브·3구 마술사",
                    Style = style,
                    DifficultyLevel = level,
                    SpinMultiplier = 1.10f,
                    PowerTendency = 0.42f,
                    CornerBias = 0.42f,
                    ShortServeRate = 0.62f,
                    PaceFactor = 0.98f,
                    BackhandPivotBias = -0.15f
                },
                _ => CreatePreset(PlaystyleArchetype.Looper, level)
            };
        }

        public PlannedAIReturn PlanReturn(BallFlightState incoming, float rallyPressure01)
        {
            float skill01 = Mathf.Clamp01((profile.DifficultyLevel - 1f) / 9f);

            // Unforced error scales down with level and up with incoming spin/corner pressure
            float errorChance = Mathf.Lerp(0.24f, 0.03f, skill01) * Mathf.Lerp(0.75f, 1.45f, rallyPressure01);
            bool error = UnityEngine.Random.value < errorChance;

            ShotKind chosenShot;
            if (profile.Style == PlaystyleArchetype.Chopper || profile.Style == PlaystyleArchetype.Tricky)
            {
                chosenShot = (incoming.Kind == ShotKind.Float && UnityEngine.Random.value < 0.65f)
                    ? ShotKind.Smash
                    : (UnityEngine.Random.value < 0.72f ? ShotKind.Cut : ShotKind.Drive);
            }
            else if (incoming.Kind == ShotKind.Float)
            {
                chosenShot = ShotKind.Smash;
            }
            else
            {
                chosenShot = UnityEngine.Random.value < (0.45f + profile.PowerTendency)
                    ? ShotKind.Drive
                    : ShotKind.Cut;
            }

            // Target placement on player half (+Z)
            float edge = TableTennisPhysics.HalfWidth * Mathf.Lerp(0.45f, 0.88f, Mathf.Clamp01(profile.CornerBias + skill01 * 0.35f));
            float targetX = UnityEngine.Random.value < 0.5f ? -edge : edge;
            float targetZ = chosenShot == ShotKind.Cut
                ? UnityEngine.Random.Range(0.35f, 0.85f)
                : UnityEngine.Random.Range(0.78f, TableTennisPhysics.HalfLength - 0.14f);

            if (error)
            {
                // Realistic miss: slightly long off the end line or wide
                targetZ += 0.24f;
            }

            float baseFlight = chosenShot == ShotKind.Cut ? 0.64f : (chosenShot == ShotKind.Smash ? 0.31f : 0.44f);
            float flightDuration = Mathf.Clamp(baseFlight * profile.PaceFactor * Mathf.Lerp(1.12f, 0.90f, skill01), 0.25f, 0.86f);

            float spinMag = profile.SpinMultiplier * Mathf.Lerp(32f, 58f, skill01);
            Vector3 spinRps = chosenShot == ShotKind.Cut
                ? new Vector3(-spinMag * 0.85f, 0f, 0f)
                : new Vector3(spinMag, Mathf.Sign(targetX) * 10f, 0f);

            // Anticipate footwork lateral target with J-Pen forehand pivot offset
            float footworkX = Mathf.Clamp(incoming.Position.x + profile.BackhandPivotBias * 0.32f, -1.25f, 1.25f);

            return new PlannedAIReturn
            {
                ShotKind = chosenShot,
                TargetTablePoint = new Vector3(targetX, TableTennisPhysics.TableHeight + TableTennisPhysics.BallRadius, targetZ),
                SpinRps = spinRps,
                FlightDuration = flightDuration,
                AnticipationFootworkX = footworkX,
                IntentionalError = error
            };
        }

        public void ExecutePlannedReturn(PlannedAIReturn plan, Vector3 contactPoint)
        {
            if (ballPhysics == null) return;
            Vector3 launchVel = ballPhysics.SolveLaunchVelocity(contactPoint, plan.TargetTablePoint, plan.SpinRps, plan.FlightDuration);
            ballPhysics.LaunchShot(contactPoint, launchVel, plan.SpinRps, plan.ShotKind, hitterSide: 1);
        }
    }
}
