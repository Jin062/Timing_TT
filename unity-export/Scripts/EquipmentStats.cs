using System;
using System.Collections.Generic;
using UnityEngine;

namespace TableTennisAAA.Equipment
{
    public enum BladeMaterial
    {
        Wood,
        InnerCarbon,
        OuterCarbon,
        Hinoki
    }

    public enum RubberCategory
    {
        Classic,
        Tensor,
        Tacky,
        ShortPips,
        MediumPips,
        LongPips,
        AntiSpin
    }

    [Serializable]
    public class BladeData
    {
        public string id;
        public string brand;
        public string name;
        public string material;
        public float speed;
        public float control;
        public string rarity;
        public string shape;
    }

    [Serializable]
    public class RubberData
    {
        public string id;
        public string brand;
        public string name;
        public string type;
        public float speed;
        public float spin;
        public float control;
        public string rarity;
        public bool isOx;
    }

    [Serializable]
    public struct AssembledRacketStats
    {
        public BladeData Blade;
        public RubberData ForehandRubber;
        public RubberData BackhandRubber;
        [Range(0f, 1f)] public float ForehandWear01;
        [Range(0f, 1f)] public float BackhandWear01;

        public float EffectiveSpeed => EvaluateSide(true).speed;
        public float EffectiveSpin => EvaluateSide(true).spin;
        public float EffectiveControl => EvaluateSide(true).control;

        /// <summary>
        /// Computes live forehand or backhand performance including rubber wear degradation
        /// (restorable via racket cleaning / sponge maintenance).
        /// </summary>
        public (float speed, float spin, float control) EvaluateSide(bool isForehand)
        {
            RubberData r = isForehand ? ForehandRubber : BackhandRubber;
            float wear = isForehand ? ForehandWear01 : BackhandWear01;

            float bladeSpd = Blade != null ? Blade.speed : 6.5f;
            float bladeCtrl = Blade != null ? Blade.control : 8.5f;
            float rubSpd = r != null ? r.speed : 7.0f;
            float rubSpin = r != null ? r.spin : 7.2f;
            float rubCtrl = r != null ? r.control : 8.5f;

            // Rubber wear primarily reduces spin grip and slightly dampens rebound speed
            float gripRetention = Mathf.Lerp(1.0f, 0.72f, Mathf.Clamp01(wear));
            float speedRetention = Mathf.Lerp(1.0f, 0.91f, Mathf.Clamp01(wear));

            float combinedSpeed = (bladeSpd * 0.52f + rubSpd * 0.48f) * speedRetention;
            float combinedSpin = rubSpin * gripRetention;
            float combinedControl = bladeCtrl * 0.50f + rubCtrl * 0.50f;

            return (combinedSpeed, combinedSpin, combinedControl);
        }

        /// <summary>
        /// Returns spin-reversal multiplier for Long Pips / Anti-Spin rubbers on passive blocks/chops.
        /// </summary>
        public float GetSpinReversalFactor(bool isForehand)
        {
            RubberData r = isForehand ? ForehandRubber : BackhandRubber;
            if (r == null) return 0f;
            return r.type switch
            {
                "lp" => r.isOx ? 0.88f : 0.74f,
                "anti" => 0.82f,
                "mp" => 0.35f,
                _ => 0f
            };
        }
    }

    [CreateAssetMenu(fileName = "EquipmentDatabase", menuName = "TableTennisAAA/Equipment Database")]
    public class EquipmentDatabaseSO : ScriptableObject
    {
        public List<BladeData> Blades = new List<BladeData>();
        public List<RubberData> Rubbers = new List<RubberData>();

        [Serializable]
        private class ExportRoot
        {
            public EquipmentBlock equipment;
        }

        [Serializable]
        private class EquipmentBlock
        {
            public List<BladeData> blades;
            public List<RubberData> rubbers;
        }

        /// <summary>
        /// Loads the real blade and rubber catalog exported from the web prototype
        /// (Assets/Resources/GameData/game_data_export.json).
        /// </summary>
        public bool ImportFromResourcesJson(string resourcePath = "GameData/game_data_export")
        {
            TextAsset asset = Resources.Load<TextAsset>(resourcePath);
            if (asset == null)
            {
                Debug.LogWarning($"[EquipmentDatabaseSO] Missing JSON resource at Resources/{resourcePath}");
                return false;
            }

            ExportRoot parsed = JsonUtility.FromJson<ExportRoot>(asset.text);
            if (parsed?.equipment == null) return false;

            Blades = parsed.equipment.blades ?? new List<BladeData>();
            Rubbers = parsed.equipment.rubbers ?? new List<RubberData>();
            return true;
        }
    }
}
