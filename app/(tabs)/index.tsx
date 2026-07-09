import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ----------------------------
// Screen Size
// ----------------------------
const SCREEN_WIDTH = Dimensions.get("window").width;
const SCREEN_HEIGHT = Dimensions.get("window").height;

// ----------------------------
// Game Constants
// ----------------------------
const SHIP_WIDTH = 50;
const SHIP_HEIGHT = 70;
// Wings extend 18px past the body on each side visually
// (see leftWing/rightWing styles), so the collision hitbox
// needs to include that overhang or asteroids will visibly
// clip the wings without ending the game.
const SHIP_WING_OVERHANG = 18;
const SHIP_HITBOX_WIDTH = SHIP_WIDTH + SHIP_WING_OVERHANG * 2;

const ASTEROID_SIZE = 35;
const MOVE_STEP = 25;
const FALL_SPEED = 8;

const HIGH_SCORE_KEY = "HIGH_SCORE";

// ----------------------------
export default function HomeScreen() {
  //----------------------------
  // SCORE
  //----------------------------
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  //----------------------------
  // GAME STATE
  //----------------------------
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  //----------------------------
  // SPACESHIP
  //----------------------------
  const [shipX, setShipX] = useState((SCREEN_WIDTH - SHIP_WIDTH) / 2);

  //----------------------------
  // ASTEROID
  //----------------------------
  const [asteroidX, setAsteroidX] = useState(
    Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE)
  );
  const [asteroidY, setAsteroidY] = useState(0);

  //----------------------------
  // LOAD HIGH SCORE
  //----------------------------
  useEffect(() => {
    loadHighScore();
  }, []);

  const loadHighScore = async () => {
    try {
      const value = await AsyncStorage.getItem(HIGH_SCORE_KEY);
      if (value != null) {
        const parsed = Number(value);
        // Guard against corrupted/non-numeric storage values,
        // which would otherwise make every future score count
        // as a "new" high score.
        if (!Number.isNaN(parsed)) {
          setHighScore(parsed);
        }
      }
    } catch (error) {
      console.log(error);
    }
  };

  //----------------------------
  // SAVE HIGH SCORE
  //----------------------------
  // Uses the functional setState form so the comparison always
  // runs against the latest high score, not a possibly-stale
  // value captured in this closure.
  const saveHighScore = (currentScore: number) => {
    setHighScore((previousHigh) => {
      if (currentScore > previousHigh) {
        AsyncStorage.setItem(
          HIGH_SCORE_KEY,
          currentScore.toString()
        ).catch((error) => console.log(error));
        return currentScore;
      }
      return previousHigh;
    });
  };

  //----------------------------
  // START GAME
  //----------------------------
  const startGame = () => {
    setScore(0);
    setGameStarted(true);
    setGameOver(false);
    setShipX((SCREEN_WIDTH - SHIP_WIDTH) / 2);
    setAsteroidY(0);
    setAsteroidX(Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE));
  };

  //----------------------------
  // MOVE LEFT
  //----------------------------
  const moveLeft = () => {
    setShipX((previous) => Math.max(previous - MOVE_STEP, 0));
  };

  //----------------------------
  // MOVE RIGHT
  //----------------------------
  const moveRight = () => {
    setShipX((previous) =>
      Math.min(previous + MOVE_STEP, SCREEN_WIDTH - SHIP_WIDTH)
    );
  };

  //----------------------------
  // GAME LOOP
  //----------------------------
  useEffect(() => {
    if (!gameStarted || gameOver) return;
    const gameLoop = setInterval(() => {
      setAsteroidY((previousY) => {
        const newY = previousY + FALL_SPEED;
        // Asteroid reached bottom
        if (newY > SCREEN_HEIGHT) {
          // Increase score
          setScore((previousScore) => previousScore + 1);
          // New random X position
          setAsteroidX(Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE));
          // Start again from top
          return -ASTEROID_SIZE;
        }
        return newY;
      });
    }, 40);
    return () => clearInterval(gameLoop);
  }, [gameStarted, gameOver]);

  //----------------------------
  // COLLISION DETECTION
  //----------------------------
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    // Spaceship position
    const shipY = SCREEN_HEIGHT - 120;

    // Hitbox matches the full visual width of the ship,
    // including the wings that extend past the body.
    const shipLeft = shipX - SHIP_WING_OVERHANG;
    const shipRight = shipLeft + SHIP_HITBOX_WIDTH;

    // Horizontal collision
    const horizontalCollision =
      asteroidX < shipRight && asteroidX + ASTEROID_SIZE > shipLeft;

    // Vertical collision
    const verticalCollision =
      asteroidY + ASTEROID_SIZE > shipY && asteroidY < shipY + SHIP_HEIGHT;

    if (horizontalCollision && verticalCollision) {
      setGameOver(true);
      setGameStarted(false);
      saveHighScore(score);
    }
  }, [asteroidX, asteroidY, shipX, score, gameStarted, gameOver]);

  //----------------------------
  // RESTART GAME
  //----------------------------
  const restartGame = () => {
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    // Reset spaceship
    setShipX((SCREEN_WIDTH - SHIP_WIDTH) / 2);
    // Reset asteroid
    setAsteroidY(-ASTEROID_SIZE);
    setAsteroidX(Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE));
  };

  //----------------------------
  // UI
  //----------------------------
  return (
    <LinearGradient
      colors={["#020617", "#0F172A", "#1E3A8A"]}
      style={styles.container}
    >
      {/* Stars */}
      <View style={styles.star1} />
      <View style={styles.star2} />
      <View style={styles.star3} />
      <View style={styles.star4} />
      <View style={styles.star5} />

      {/* Title */}
      <Text style={styles.title}>🚀 Space Escape Runner</Text>

      {/* Current Score & High Score (pre-game only) */}
      {!gameStarted && !gameOver && (
        <>
          <View style={styles.scoreCard}>
            <Text style={styles.scoreTitle}>SCORE</Text>
            <Text style={styles.score}>{score}</Text>
          </View>

          <View style={styles.scoreCard}>
            <Text style={styles.scoreTitle}>HIGH SCORE</Text>
            <Text style={styles.score}>{highScore}</Text>
          </View>
        </>
      )}

      {/* Compact score display while playing */}
      {gameStarted && !gameOver && (
        <View style={styles.miniScoreBar}>
          <Text style={styles.miniScoreText}>Score: {score}</Text>
          <Text style={styles.miniScoreText}>Best: {highScore}</Text>
        </View>
      )}

      {/* Start Button */}
      {!gameStarted && !gameOver && (
        <TouchableOpacity style={styles.startButton} onPress={startGame}>
          <Text style={styles.buttonText}>START GAME</Text>
        </TouchableOpacity>
      )}

      {/* Asteroid */}
      {gameStarted && (
        <View
          style={[
            styles.asteroid,
            {
              left: asteroidX,
              top: asteroidY,
            },
          ]}
        >
          <View style={styles.crater1} />
          <View style={styles.crater2} />
          <View style={styles.crater3} />
        </View>
      )}

      {/* Spaceship */}
      {gameStarted && (
        <View
          style={[
            styles.spaceshipContainer,
            {
              left: shipX,
            },
          ]}
        >
          <View style={styles.cockpit} />
          <View style={styles.leftWing} />
          <View style={styles.shipBody} />
          <View style={styles.rightWing} />
          <View style={styles.engine} />
          <View style={styles.flameLeft} />
          <View style={styles.flameRight} />
        </View>
      )}

      {/* Controls */}
      {gameStarted && (
        <View style={styles.controls}>
          <TouchableOpacity style={styles.controlButton} onPress={moveLeft}>
            <Text style={styles.buttonText}>◀ LEFT</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlButton} onPress={moveRight}>
            <Text style={styles.buttonText}>RIGHT ▶</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Game Over */}
      {gameOver && (
        <View style={styles.gameOverOverlay}>
          <View style={styles.gameOverBox}>
            <Text style={styles.gameOverTitle}>💥 GAME OVER</Text>
            <Text style={styles.gameOverScore}>Final Score : {score}</Text>
            <Text style={styles.gameOverScore}>High Score : {highScore}</Text>
            <TouchableOpacity style={styles.startButton} onPress={restartGame}>
              <Text style={styles.buttonText}>PLAY AGAIN</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
  },

  // -----------------------
  // TITLE
  // -----------------------

  title: {
    fontSize: 34,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 60,
    marginBottom: 20,
    letterSpacing: 2,
    textShadowColor: "#38BDF8",
    textShadowRadius: 10,
    zIndex: 10,
  },

  // -----------------------
  // SCORE CARD
  // -----------------------

  scoreCard: {
    width: "85%",
    padding: 20,
    marginVertical: 8,
    borderRadius: 20,
    alignItems: "center",

    backgroundColor: "rgba(255,255,255,0.08)",

    borderWidth: 1,

    borderColor: "rgba(255,255,255,0.15)",
    zIndex: 10,
  },

  scoreTitle: {
    color: "#CBD5E1",
    fontSize: 16,
    fontWeight: "bold",
  },

  score: {
    fontSize: 42,
    color: "#38BDF8",
    fontWeight: "900",
    marginTop: 8,
  },

  // -----------------------
  // MINI SCORE BAR (in-game)
  // -----------------------

  miniScoreBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "85%",
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    zIndex: 10,
  },

  miniScoreText: {
    color: "#38BDF8",
    fontSize: 16,
    fontWeight: "700",
  },

  // -----------------------
  // BUTTONS
  // -----------------------

  startButton: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 35,
    paddingVertical: 15,
    borderRadius: 18,
    marginTop: 20,

    elevation: 8,
  },

  controls: {
    position: "absolute",
    bottom: 150,
    flexDirection: "row",
    gap: 20,
  },

  controlButton: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 18,
    elevation: 6,
  },

  buttonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },

  // -----------------------
  // SPACESHIP
  // -----------------------

  spaceshipContainer: {
    position: "absolute",
    bottom: 40,
    alignItems: "center",
  },

  cockpit: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#38BDF8",
    marginBottom: -2,
    zIndex: 2,
  },

  shipBody: {
    width: 50,
    height: 70,
    backgroundColor: "#60A5FA",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },

  leftWing: {
    position: "absolute",
    width: 20,
    height: 40,
    backgroundColor: "#93C5FD",
    left: -18,
    top: 22,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },

  rightWing: {
    position: "absolute",
    width: 20,
    height: 40,
    backgroundColor: "#93C5FD",
    right: -18,
    top: 22,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },

  engine: {
    position: "absolute",
    width: 16,
    height: 20,
    backgroundColor: "#374151",
    bottom: -20,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },

  flameLeft: {
    position: "absolute",
    width: 8,
    height: 18,
    backgroundColor: "#F97316",
    bottom: -35,
    left: 10,
    borderRadius: 5,
  },

  flameRight: {
    position: "absolute",
    width: 8,
    height: 18,
    backgroundColor: "#FACC15",
    bottom: -35,
    right: 10,
    borderRadius: 5,
  },

  // -----------------------
  // ASTEROID
  // -----------------------

  asteroid: {
    position: "absolute",
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#7C5A3A",
    zIndex: 1,
  },

  crater1: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#5A3F29",
    top: 8,
    left: 7,
  },

  crater2: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#5A3F29",
    right: 7,
    top: 16,
  },

  crater3: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#5A3F29",
    bottom: 6,
    left: 16,
  },

  // -----------------------
  // GAME OVER
  // -----------------------

  gameOverOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 20,
    elevation: 20,
  },

  gameOverBox: {
    width: "90%",
    padding: 35,
    borderRadius: 24,
    alignItems: "center",

    backgroundColor: "rgba(153,27,27,0.95)",
  },

  gameOverTitle: {
    color: "#FFFFFF",
    fontSize: 40,
    fontWeight: "900",
    marginBottom: 16,
  },

  gameOverScore: {
    color: "#FFFFFF",
    fontSize: 22,
    marginVertical: 6,
  },

  // -----------------------
  // STARS
  // -----------------------

  star1: {
    position: "absolute",
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    top: 70,
    left: 30,
  },

  star2: {
    position: "absolute",
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    top: 160,
    right: 60,
  },

  star3: {
    position: "absolute",
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
    top: 250,
    left: 120,
  },

  star4: {
    position: "absolute",
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    top: 340,
    right: 120,
  },

  star5: {
    position: "absolute",
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    top: 450,
    left: 250,
  },
});
