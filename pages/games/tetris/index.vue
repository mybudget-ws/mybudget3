<script setup>
import { IconPlayerPlayFilled, IconPlayerPauseFilled, IconRefresh, IconArrowLeft, IconArrowRight, IconArrowDown, IconRotateClockwise, IconChevronsDown } from '@tabler/icons-vue';

const WIDTH = 10;
const HEIGHT = 20;

const SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  Z: [[1, 1, 0], [0, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
};

const COLORS = {
  I: '#38bdf8',
  O: '#facc15',
  T: '#a78bfa',
  S: '#4ade80',
  Z: '#f87171',
  J: '#60a5fa',
  L: '#fb923c',
};

const TYPES = Object.keys(SHAPES);

const emptyBoard = () => Array.from(
  { length: HEIGHT },
  () => Array(WIDTH).fill(null),
);

const board = ref(emptyBoard());
const current = ref(null);
const next = ref(null);

const score = ref(0);
const lines = ref(0);
const level = ref(1);

const status = ref('ready');

const dropInterval = computed(() => Math.max(80, 800 - (level.value - 1) * 65));

const createPiece = (type) => {
  const shape = SHAPES[type];

  return {
    type,
    shape: shape.map(row => [...row]),
    x: Math.floor((WIDTH - shape[0].length) / 2),
    y: 0,
  };
};

const randomType = () => TYPES[Math.floor(Math.random() * TYPES.length)];

const collision = (piece, x = piece.x, y = piece.y, shape = piece.shape) => {
  return shape.some((row, dy) =>
    row.some((cell, dx) => {
      if (!cell) return false;

      const nx = x + dx;
      const ny = y + dy;

      return (
        nx < 0 ||
        nx >= WIDTH ||
        ny >= HEIGHT ||
        (ny >= 0 && board.value[ny][nx] !== null)
      );
    }),
  );
};

const spawnPiece = () => {
  current.value = createPiece(next.value || randomType());
  next.value = randomType();

  if (collision(current.value)) {
    status.value = 'over';
  }
};

const rotateShape = (shape) => {
  return shape[0].map((_, index) =>
    shape.map(row => row[index]).reverse(),
  );
};

const move = (dx, dy) => {
  if (status.value !== 'playing' || !current.value) return;

  if (!collision(current.value, current.value.x + dx, current.value.y + dy)) {
    current.value.x += dx;
    current.value.y += dy;
  } else if (dy > 0) {
    lockPiece();
  }
};

const rotate = () => {
  if (status.value !== 'playing' || !current.value) return;

  const rotated = rotateShape(current.value.shape);

  if (!collision(current.value, current.value.x, current.value.y, rotated)) {
    current.value.shape = rotated;
  }
};

const lockPiece = () => {
  const piece = current.value;

  if (!piece) return;

  piece.shape.forEach((row, dy) => {
    row.forEach((cell, dx) => {
      if (cell) {
        const y = piece.y + dy;
        const x = piece.x + dx;

        if (y >= 0 && y < HEIGHT) {
          board.value[y][x] = piece.type;
        }
      }
    });
  });

  clearLines();
  spawnPiece();
};

const clearLines = () => {
  const remaining = board.value.filter(
    row => row.some(cell => cell === null),
  );

  const cleared = HEIGHT - remaining.length;

  if (!cleared) return;

  board.value = [
    ...Array.from({ length: cleared }, () => Array(WIDTH).fill(null)),
    ...remaining,
  ];

  const points = [0, 100, 300, 500, 800];

  score.value += points[cleared] * level.value;
  lines.value += cleared;
  level.value = Math.floor(lines.value / 10) + 1;
};

const hardDrop = () => {
  if (status.value !== 'playing' || !current.value) return;

  let distance = 0;

  while (!collision(current.value, current.value.x, current.value.y + 1)) {
    current.value.y++;
    distance++;
  }

  score.value += distance * 2;
  lockPiece();
};

const startGame = () => {
  board.value = emptyBoard();
  score.value = 0;
  lines.value = 0;
  level.value = 1;

  next.value = randomType();
  status.value = 'playing';

  spawnPiece();
};

const togglePause = () => {
  if (status.value === 'playing') {
    status.value = 'paused';
  } else if (status.value === 'paused') {
    status.value = 'playing';
  }
};

const handleKeydown = (event) => {
  const keys = [
    'ArrowLeft',
    'ArrowRight',
    'ArrowDown',
    'ArrowUp',
    ' ',
    'p',
    'P',
  ];

  if (!keys.includes(event.key)) return;

  event.preventDefault();

  if (event.key === 'p' || event.key === 'P') {
    togglePause();
    return;
  }

  if (status.value !== 'playing') return;

  switch (event.key) {
    case 'ArrowLeft':
      move(-1, 0);
      break;
    case 'ArrowRight':
      move(1, 0);
      break;
    case 'ArrowDown':
      move(0, 1);
      score.value += 1;
      break;
    case 'ArrowUp':
      rotate();
      break;
    case ' ':
      hardDrop();
      break;
  }
};

const displayedBoard = computed(() => {
  const result = board.value.map(row => [...row]);

  if (!current.value) return result;

  const piece = current.value;

  piece.shape.forEach((row, dy) => {
    row.forEach((cell, dx) => {
      if (!cell) return;

      const x = piece.x + dx;
      const y = piece.y + dy;

      if (y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH) {
        result[y][x] = piece.type;
      }
    });
  });

  return result;
});

const nextPreview = computed(() => {
  const shape = SHAPES[next.value];

  if (!shape) {
    return Array.from({ length: 4 }, () => Array(4).fill(null));
  }

  return Array.from({ length: 4 }, (_, y) =>
    Array.from({ length: 4 }, (_, x) => {
      const offsetX = Math.floor((4 - shape[0].length) / 2);
      const offsetY = Math.floor((4 - shape.length) / 2);

      return shape[y - offsetY]?.[x - offsetX]
        ? next.value
        : null;
    }),
  );
});

watch(
  [status, dropInterval],
  ([newStatus, interval], _, onCleanup) => {
    if (newStatus !== 'playing') return;

    const timer = setInterval(() => move(0, 1), interval);

    onCleanup(() => clearInterval(timer));
  },
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <div class='game-page'>
    <div class='game-header'>
      <div>
        <h1 class='h2 mb-1'>Тетрис</h1>
        <div class='text-secondary'>
          Классическая игра
        </div>
      </div>

      <div class='d-flex gap-2'>
        <button
          v-if='status === &apos;playing&apos; || status === &apos;paused&apos;'
          class='btn btn-outline-secondary'
          @click='togglePause'
        >
          <IconPlayerPauseFilled v-if='status === &apos;playing&apos;' size='18' />
          <IconPlayerPlayFilled v-else size='18' />
          <span class='d-none d-sm-inline ms-1'>
            {{ status === 'playing' ? 'Пауза' : 'Продолжить' }}
          </span>
        </button>

        <button class='btn btn-primary' @click='startGame'>
          <IconRefresh size='18' />
          <span class='ms-1'>
            {{ status === 'ready' ? 'Начать игру' : 'Заново' }}
          </span>
        </button>
      </div>
    </div>

    <div class='game-layout'>
      <div class='game-board-wrapper'>
        <div class='game-board'>
          <div
            v-for='(row, y) in displayedBoard'
            :key='y'
            class='game-row'
          >
            <div
              v-for='(cell, x) in row'
              :key='x'
              class='game-cell'
              :class='{ filled: cell }'
              :style='cell ? { backgroundColor: COLORS[cell] } : {}'
            />
          </div>

          <div v-if='status !== &apos;playing&apos;' class='game-overlay'>
            <template v-if='status === &apos;ready&apos;'>
              <h2>Тетрис</h2>
              <p>Готов к игре?</p>
            </template>

            <template v-else-if='status === &apos;paused&apos;'>
              <h2>Пауза</h2>
              <p>Игра приостановлена</p>
            </template>

            <template v-else>
              <h2>Игра окончена</h2>
              <p>Ваш результат: {{ score }}</p>
            </template>

            <button
              class='btn btn-primary'
              @click='status === &apos;paused&apos; ? togglePause() : startGame()'
            >
              <IconPlayerPlayFilled size='18' />
              {{ status === 'paused' ? 'Продолжить' : 'Играть' }}
            </button>
          </div>
        </div>
      </div>

      <div class='game-sidebar'>
        <div class='card'>
          <div class='card-body'>
            <div class='text-secondary small mb-1'>Счёт</div>
            <div class='h1 mb-0'>{{ score.toLocaleString('ru-RU') }}</div>
          </div>
        </div>

        <div class='card'>
          <div class='card-body'>
            <div class='text-secondary small mb-1'>Рекорд</div>
            <div class='h2 mb-0'>{{ score.toLocaleString('ru-RU') }}</div>
          </div>
        </div>

        <div class='card'>
          <div class='card-body'>
            <div class='text-secondary small mb-1'>Уровень</div>
            <div class='h2 mb-0'>{{ level }}</div>

            <div class='text-secondary small mt-2'>
              Линий: {{ lines }}
            </div>
          </div>
        </div>

        <div class='card'>
          <div class='card-body'>
            <div class='text-secondary small mb-2'>Следующая фигура</div>

            <div class='next-piece'>
              <div v-for='(row, y) in nextPreview' :key='y' class='next-row'>
                <div
                  v-for='(cell, x) in row'
                  :key='x'
                  class='next-cell'
                  :style='cell ? { backgroundColor: COLORS[cell] } : {}'
                />
              </div>
            </div>
          </div>
        </div>

        <div class='game-controls d-none d-md-block'>
          <div class='fw-semibold mb-2'>Управление</div>
          <div><kbd>←</kbd> <kbd>→</kbd> Движение</div>
          <div><kbd>↑</kbd> Поворот</div>
          <div><kbd>↓</kbd> Ускорить</div>
          <div><kbd>Space</kbd> Сбросить</div>
          <div><kbd>P</kbd> Пауза</div>
        </div>
      </div>
    </div>

    <div class='mobile-controls d-md-none'>
      <button class='btn btn-outline-secondary' @click='move(-1, 0)'>
        <IconArrowLeft size='22' />
      </button>

      <button class='btn btn-outline-secondary' @click='move(0, 1)'>
        <IconArrowDown size='22' />
      </button>

      <button class='btn btn-outline-secondary' @click='move(1, 0)'>
        <IconArrowRight size='22' />
      </button>

      <button class='btn btn-outline-secondary' @click='rotate'>
        <IconRotateClockwise size='22' />
      </button>

      <button class='btn btn-primary' @click='hardDrop'>
        <IconChevronsDown size='22' />
      </button>
    </div>
  </div>
</template>

<style scoped>
.game-page {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px;
}

.game-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.game-layout {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 20px;
}

.game-board-wrapper {
  width: min(100%, 340px);
  flex-shrink: 0;
}

.game-board {
  position: relative;
  display: grid;
  grid-template-rows: repeat(20, 1fr);
  width: 100%;
  aspect-ratio: 1 / 2;
  padding: 4px;
  overflow: hidden;
  background: var(--tblr-bg-surface);
  border: 1px solid var(--tblr-border-color);
  border-radius: 8px;
  gap: 2px;
}

.game-row {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 2px;
  min-height: 0;
}

.game-cell,
.next-cell {
  min-width: 0;
  min-height: 0;
  background: var(--tblr-bg-surface-secondary);
  border-radius: 2px;
}

.game-cell.filled,
.next-cell:not(:empty) {
  border: 1px solid #ffffff35;
  box-shadow: inset 0 0 5px #00000025;
}

.game-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  text-align: center;
  background: color-mix(in srgb, var(--tblr-bg-surface) 88%, transparent);
}

.game-overlay h2 {
  font-size: 24px;
  font-weight: 700;
}

.game-overlay p {
  color: var(--tblr-secondary);
}

.game-sidebar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 190px;
  flex-shrink: 0;
}

.game-sidebar .card {
  margin: 0;
}

.next-piece {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px;
}

.next-row {
  display: grid;
  grid-template-columns: repeat(4, 22px);
  gap: 3px;
}

.next-cell {
  width: 22px;
  height: 22px;
}

.game-controls {
  font-size: 13px;
  line-height: 2;
  color: var(--tblr-secondary);
}

.game-controls kbd {
  min-width: 24px;
  display: inline-block;
  text-align: center;
  margin-right: 3px;
}

.mobile-controls {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

.mobile-controls .btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  padding: 0;
}

@media (max-width: 480px) {
  .game-page {
    padding: 16px 8px;
  }

  .game-layout {
    gap: 10px;
  }

  .game-board-wrapper {
    width: min(100%, 280px);
  }

  .game-sidebar {
    width: 105px;
    gap: 8px;
  }

  .game-sidebar .card-body {
    padding: 10px;
  }

  .game-sidebar .h1 {
    font-size: 20px;
  }

  .game-sidebar .h2 {
    font-size: 18px;
  }

  .next-row {
    grid-template-columns: repeat(4, 15px);
    gap: 2px;
  }

  .next-cell {
    width: 15px;
    height: 15px;
  }
}
</style>
