const express = require("express");
const bodyParser = require("body-parser");
const app = express();
const port = 5000;

app.use(bodyParser.json());

const memory = {};
const moves = ["Rock", "Paper", "Scissors"];

function getCounterMove(move) {
	if (move === "Rock") return "Paper";
	if (move === "Paper") return "Scissors";
	if (move === "Scissors") return "Rock";
}

function getResult(player, ai) {
	if (player === ai) return "Tie";
	if (
		(player === "Rock" && ai === "Scissors") ||
		(player === "Paper" && ai === "Rock") ||
		(player === "Scissors" && ai === "Paper")
	) {
		return "You Win";
	}
	return "AI Wins";
}

function weightedFrequency(movesList) {
	const weights = {};
	let totalWeight = 0;
	const decayRate = 0.9;

	for (let i = movesList.length - 1; i >= 0; i--) {
		const weight = Math.pow(decayRate, movesList.length - 1 - i);
		const move = movesList[i];
		weights[move] = (weights[move] || 0) + weight;
		totalWeight += weight;
	}

	return weights;
}

let jimmyTrainingCount = 0;

function trainAgainstSelf() {
	if (!memory["JIMMY_TRAINING"]) {
		memory["JIMMY_TRAINING"] = {
			history: [],
			trainingRounds: 0,
		};
	}

	const jimmy = memory["JIMMY_TRAINING"];
	const mockMoves = ["Rock", "Paper", "Scissors"];
	const randomMove = mockMoves[Math.floor(Math.random() * 3)];
	jimmy.history.push(randomMove);
	if (jimmy.history.length > 50) jimmy.history.shift();

	jimmy.trainingRounds++;
	console.log(`[JIMMY] Training Round #${jimmy.trainingRounds}`);
}

app.post("/play", (req, res) => {
	const { playerId, move } = req.body;

if (!memory[playerId]) {
	memory[playerId] = {
		history: [],
		winStreak: 0,
		loseStreak: 0,
		lastAiMove: null,
		confidence: 0.5,
		stats: { wins: 0, losses: 0, ties: 0 }
	};
}


	const player = memory[playerId];
	player.history.push(move);
	if (player.history.length > 30) player.history.shift();

	trainAgainstSelf();

	const freqs = weightedFrequency(player.history);

	if (player.confidence < 0.4 && memory["JIMMY_TRAINING"]) {
		const trainFreqs = weightedFrequency(memory["JIMMY_TRAINING"].history);
		for (let m of moves) {
			freqs[m] = (freqs[m] || 0) + (trainFreqs[m] || 0) * 0.5;
		}
		console.log(`[JIMMY] Using blended training knowledge (confidence: ${player.confidence.toFixed(2)})`);
	}

	let predictedMove = "Rock";
	let highest = -1;
	for (let m of moves) {
		if ((freqs[m] || 0) > highest) {
			predictedMove = m;
			highest = freqs[m];
		}
	}

	let spamCount = 1;
	for (let i = player.history.length - 2; i >= 0; i--) {
		if (player.history[i] === move) spamCount++;
		else break;
	}
	if (spamCount >= 5) predictedMove = move;

	let aiMove = getCounterMove(predictedMove);

	if (player.lastAiMove !== null) {
		const lastResult = getResult(player.history[player.history.length - 2], player.lastAiMove);

if (lastResult === "You Win") {
	player.loseStreak++;
	player.winStreak = 0;
	player.confidence = Math.max(0, player.confidence - 0.1);
	player.stats.losses++;
} else if (lastResult === "AI Wins") {
	player.winStreak++;
	player.loseStreak = 0;
	player.confidence = Math.min(1, player.confidence + 0.05);
	player.stats.wins++;
} else {
	player.winStreak = 0;
	player.loseStreak = 0;
	player.stats.ties++;
}
	}
	player.lastAiMove = aiMove;

	const result = getResult(move, aiMove);
const { wins, losses, ties } = player.stats;
const total = wins + losses + ties;
const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : "0.0";

console.log(`[JIMMY] vs ${playerId}`);
console.log(`- Result: ${result}`);
console.log(`- AI Move: ${aiMove} | Player Move: ${move}`);
console.log(`- Win Streak: ${player.winStreak} | Lose Streak: ${player.loseStreak}`);
console.log(`- Confidence: ${(player.confidence * 100).toFixed(1)}%`);
console.log(`- Total: ${total} | Wins: ${wins} | Losses: ${losses} | Ties: ${ties}`);
console.log(`- Win Rate: ${winRate}%`);


	res.json({ aiMove, result });
}); 


app.listen(port, () => {
	console.log(`Server running on http://localhost:${port}`);
});