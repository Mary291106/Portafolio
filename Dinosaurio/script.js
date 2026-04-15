const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let dino = { x: 50, y: 140, width: 40, height: 40, dy: 0, jumping: false };
let gravity = 2;
let obstacles = [];
let score = 0;
let gameOver = false;

// Cargar récord guardado
let record = localStorage.getItem("record") || 0;

function drawDino() {
  ctx.fillStyle = "black";
  ctx.fillRect(dino.x, dino.y, dino.width, dino.height);
}

function drawObstacles() {
  ctx.fillStyle = "green";
  obstacles.forEach(o => {
    ctx.fillRect(o.x, o.y, o.width, o.height);
  });
}

function updateObstacles() {
  obstacles.forEach(o => o.x -= 5);
  if (obstacles.length === 0 || obstacles[obstacles.length - 1].x < 500) {
    obstacles.push({ x: 800, y: 160, width: 20, height: 30 });
  }
  obstacles = obstacles.filter(o => o.x + o.width > 0);
}

function checkCollision() {
  for (let o of obstacles) {
    if (
      dino.x < o.x + o.width - 5 &&
      dino.x + dino.width > o.x + 5 &&
      dino.y < o.y + o.height - 5 &&
      dino.y + dino.height > o.y + 5
    ) {
      gameOver = true;
      // Actualizar récord si se supera
      if (score > record) {
        record = score;
        localStorage.setItem("record", record);
      }
    }
  }
}

function updateDino() {
  dino.y += dino.dy;
  if (dino.y < 140) {
    dino.dy += gravity;
  } else {
    dino.y = 140;
    dino.dy = 0;
    dino.jumping = false;
  }
}

function drawScore() {
  ctx.fillStyle = "black";
  ctx.font = "20px Arial";
  ctx.fillText("Score: " + score, 650, 30);
  ctx.fillText("Record: " + record, 650, 60);
}

function drawGameOver() {
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(200, 50, 400, 100);
  ctx.fillStyle = "white";
  ctx.font = "30px Arial";
  ctx.fillText("¡Game Over!", 320, 100);
  ctx.font = "20px Arial";
  ctx.fillText("Haz clic para reiniciar", 300, 130);
}

function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawDino();
  updateDino();
  updateObstacles();
  drawObstacles();
  checkCollision();
  drawScore();

  if (gameOver) {
    drawGameOver();
    return; // detener el loop
  }

  score++;
  requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", e => {
  if (e.code === "Space" && !dino.jumping && !gameOver) {
    dino.dy = -20;
    dino.jumping = true;
  }
});

// Reiniciar con clic
canvas.addEventListener("click", () => {
  if (gameOver) {
    score = 0;
    obstacles = [];
    gameOver = false;
    gameLoop();
  }
});

gameLoop();
