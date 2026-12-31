using System;
using UnityEngine;

namespace TableTennisAAA.Rules
{
    public enum GameModeId
    {
        Story,
        Ranked,
        WorldTour,
        StreakTower,
        SpecialChallenge,
        VsCpu,
        VsFriendOnline,
        LocalTwoPlayer,
        ArcadeRallySurvival,
        ArcadeTableSurvival,
        ArcadeTargetBlitz,
        ArcadeServeSniper,
        PracticeRobot
    }

    [Serializable]
    public struct MatchConfig
    {
        public GameModeId Mode;
        public int PointsToWinGame; // 5, 11, or 21
        public int GamesToWinMatch; // 1 (Bo1), 2 (Bo3), 3 (Bo5)
        public int InitialServer;   // 0 = P1, 1 = P2
    }

    [Serializable]
    public struct MatchScoreState
    {
        public int P1Points;
        public int P2Points;
        public int P1Games;
        public int P2Games;
        public int CurrentServer;
        public bool IsDeuce;
        public bool IsMatchPoint;
        public bool MatchFinished;
        public int WinnerSide; // -1 none, 0 P1, 1 P2
    }

    /// <summary>
    /// Official ITTF scoring state machine supporting 5/11/21pt formats, deuce (1-serve alternation),
    /// 2-serve rotation, Bo1/Bo3/Bo5 series, and clean event hooks for UI Toolkit broadcast scorebugs.
    /// </summary>
    public class MatchRuleEngine : MonoBehaviour
    {
        public MatchConfig Config { get; private set; }
        public MatchScoreState Score { get; private set; }

        public event Action<MatchScoreState> OnScoreChanged;
        public event Action<int, MatchScoreState> OnGameWon;  // winnerSide
        public event Action<int, MatchScoreState> OnMatchWon; // winnerSide

        private int _gameStartServer;

        public void StartMatch(MatchConfig config)
        {
            Config = new MatchConfig
            {
                Mode = config.Mode,
                PointsToWinGame = config.PointsToWinGame > 0 ? config.PointsToWinGame : 11,
                GamesToWinMatch = config.GamesToWinMatch > 0 ? config.GamesToWinMatch : 1,
                InitialServer = config.InitialServer == 1 ? 1 : 0
            };

            _gameStartServer = Config.InitialServer;
            Score = new MatchScoreState
            {
                CurrentServer = _gameStartServer,
                WinnerSide = -1
            };

            OnScoreChanged?.Invoke(Score);
        }

        public void AwardPoint(int scoringSide)
        {
            if (Score.MatchFinished) return;

            var s = Score;
            if (scoringSide == 0) s.P1Points++;
            else s.P2Points++;

            int target = Config.PointsToWinGame;
            int diff = Mathf.Abs(s.P1Points - s.P2Points);
            bool gameWon = (s.P1Points >= target || s.P2Points >= target) && diff >= 2;

            if (gameWon)
            {
                int gameWinner = s.P1Points > s.P2Points ? 0 : 1;
                if (gameWinner == 0) s.P1Games++;
                else s.P2Games++;

                if (s.P1Games >= Config.GamesToWinMatch || s.P2Games >= Config.GamesToWinMatch)
                {
                    s.MatchFinished = true;
                    s.WinnerSide = gameWinner;
                    Score = s;
                    OnScoreChanged?.Invoke(Score);
                    OnMatchWon?.Invoke(gameWinner, Score);
                    return;
                }

                // Advance to next game and alternate initial server
                Score = s;
                OnGameWon?.Invoke(gameWinner, Score);

                _gameStartServer = 1 - _gameStartServer;
                s.P1Points = 0;
                s.P2Points = 0;
                s.IsDeuce = false;
                s.IsMatchPoint = false;
                s.CurrentServer = _gameStartServer;
                Score = s;
                OnScoreChanged?.Invoke(Score);
                return;
            }

            // Deuce & serve rotation (2 serves each normally; 1 serve each at deuce)
            int deuceThreshold = target - 1;
            s.IsDeuce = s.P1Points >= deuceThreshold && s.P2Points >= deuceThreshold;

            int totalPts = s.P1Points + s.P2Points;
            if (s.IsDeuce)
            {
                int extraPts = totalPts - (deuceThreshold * 2);
                s.CurrentServer = (_gameStartServer + extraPts) % 2;
            }
            else
            {
                int serveBlock = Config.PointsToWinGame >= 21 ? 5 : 2;
                s.CurrentServer = (_gameStartServer + (totalPts / serveBlock)) % 2;
            }

            bool p1GamePt = s.P1Points >= target - 1 && s.P1Points > s.P2Points;
            bool p2GamePt = s.P2Points >= target - 1 && s.P2Points > s.P1Points;
            s.IsMatchPoint = (p1GamePt && s.P1Games + 1 >= Config.GamesToWinMatch)
                          || (p2GamePt && s.P2Games + 1 >= Config.GamesToWinMatch);

            Score = s;
            OnScoreChanged?.Invoke(Score);
        }
    }
}
