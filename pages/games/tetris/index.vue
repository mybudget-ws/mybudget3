<script setup>
import {
  IconPlayerPlayFilled,
  IconPlayerPauseFilled,
  IconRefresh,
  IconArrowLeft,
  IconArrowRight,
  IconArrowDown,
  IconArrowUp,
  IconRotateClockwise,
  IconChevronsDown,
} from '@tabler/icons-vue';

const WIDTH = 10;
const HEIGHT = 20;
const BEST_KEY = 'tetris-best-score';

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
const best = ref(0);
const lines = ref(0);
const level = ref(1);

const status = ref('ready');

const clearingRows = ref([]);
const isHardDropping = ref(false);
const gameId = ref(0);

const dropInterval = computed(() => Math.max(80, 800 - (level.value - 1) * 65));

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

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

const canControl = () =>
  status.value === 'playing' &&
  current.value !== null &&
  !isHardDropping.value;

// Возвращает true, только если фигура действительно сдвинулась
const move = (dx, dy) => {
  if (!canControl()) return false;

  if (!collision(current.value, current.value.x + dx, current.value.y + dy)) {
    current.value.x += dx;
    current.value.y += dy;
    return true;
  }

  if (dy > 0) {
    lockPiece();
  }

  return false;
};

const softDrop = () => {
  if (move(0, 1)) {
    score.value += 1;
  }
};

const rotate = () => {
  if (!canControl()) return;

  const piece = current.value;
  const rotated = rotateShape(piece.shape);

  // Если у стены или блока тесно, пробуем отодвинуть фигуру по горизонтали
  const offset = [0, -1, 1, -2, 2].find(
    dx => !collision(piece, piece.x + dx, piece.y, rotated),
  );

  if (offset !== undefined) {
    piece.x += offset;
    piece.shape = rotated;
  }
};

const lockPiece = async () => {
  const piece = current.value;

  if (!piece) return;

  const session = gameId.value;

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

  current.value = null;

  const fullRows = board.value
    .map((row, index) => row.every(cell => cell !== null) ? index : -1)
    .filter(index => index !== -1);

  if (fullRows.length) {
    clearingRows.value = fullRows;

    await delay(180);

    if (gameId.value !== session) return;

    const remaining = board.value.filter(
      (_, index) => !fullRows.includes(index),
    );

    board.value = [
      ...Array.from(
        { length: fullRows.length },
        () => Array(WIDTH).fill(null),
      ),
      ...remaining,
    ];

    const points = [0, 100, 300, 500, 800];

    score.value += points[fullRows.length] * level.value;
    lines.value += fullRows.length;
    level.value = Math.floor(lines.value / 10) + 1;

    clearingRows.value = [];
  }

  if (gameId.value === session) {
    spawnPiece();
  }
};

const hardDrop = async () => {
  if (!canControl()) return;

  const session = gameId.value;

  isHardDropping.value = true;

  let distance = 0;

  while (!collision(current.value, current.value.x, current.value.y + 1)) {
    current.value.y++;
    distance++;
  }

  score.value += distance * 2;

  await delay(110);

  if (gameId.value !== session) return;

  isHardDropping.value = false;

  lockPiece();
};

const startGame = () => {
  gameId.value++;

  clearingRows.value = [];
  isHardDropping.value = false;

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
  // Не перехватываем системные сочетания (Ctrl+P и т. п.)
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  // Вне игры клавиши должны работать как обычно (прокрутка, кнопки)
  if (status.value !== 'playing' && status.value !== 'paused') return;

  // event.code не зависит от раскладки: пауза работает и на русской
  const isPause = event.code === 'KeyP';
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '];

  if (!isPause && !keys.includes(event.key)) return;

  event.preventDefault();

  if (isPause) {
    if (!event.repeat) togglePause();
    return;
  }

  switch (event.key) {
    case 'ArrowLeft':
      move(-1, 0);
      break;

    case 'ArrowRight':
      move(1, 0);
      break;

    case 'ArrowDown':
      softDrop();
      break;

    case 'ArrowUp':
      rotate();
      break;

    case ' ':
      // Удержание пробела не должно сбрасывать фигуры одну за другой
      if (!event.repeat) hardDrop();
      break;
  }
};

// Падающая фигура рисуется в тех же клетках, что и поле,
// поэтому расстояния между квадратиками всегда одинаковые
const displayBoard = computed(() => {
  const result = board.value.map(row => [...row]);
  const piece = current.value;

  if (!piece) return result;

  piece.shape.forEach((row, dy) => {
    row.forEach((cell, dx) => {
      const y = piece.y + dy;

      if (cell && result[y]) {
        result[y][piece.x + dx] = piece.type;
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

watch(score, (value) => {
  if (value <= best.value) return;

  best.value = value;

  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // хранилище недоступно: рекорд живёт до перезагрузки страницы
  }
});

watch(
  [status, dropInterval, gameId],
  ([newStatus, interval], _, onCleanup) => {
    if (newStatus !== 'playing') return;

    const timer = setInterval(() => move(0, 1), interval);

    onCleanup(() => clearInterval(timer));
  },
);

onMounted(() => {
  try {
    best.value = Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    best.value = 0;
  }

  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  // Останавливаем отложенные действия после ухода со страницы
  gameId.value++;
  status.value = 'ready';
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <div class='game-page'>
    <div class='game-header'>
      <div>
        <NuxtLink
          to='/games'
          class='btn btn-ghost-secondary btn-sm'
        >
          <IconArrowLeft size='18' />
          Назад
        </NuxtLink>
      </div>

      <div class='d-flex gap-2'>
        <button
          v-if='status === "playing" || status === "paused"'
          class='btn btn-outline-secondary'
          @click='togglePause(); $event.currentTarget.blur()'
        >
          <IconPlayerPauseFilled v-if='status === "playing"' size='18' />
          <IconPlayerPlayFilled v-else size='18' />
          <span class='d-none d-sm-inline ms-1'>
            {{ status === 'playing' ? 'Пауза' : 'Продолжить' }}
          </span>
        </button>

        <button class='btn btn-primary' @click='startGame(); $event.currentTarget.blur()'>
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
            v-for='(row, y) in displayBoard'
            :key='y'
            class='game-row'
            :class='{ clearing: clearingRows.includes(y) }'
          >
            <div
              v-for='(cell, x) in row'
              :key='x'
              class='game-cell'
              :class='{ filled: cell }'
              :style='cell ? { backgroundColor: COLORS[cell] } : {}'
            />
          </div>

          <div v-if='status !== "playing"' class='game-overlay'>
            <template v-if='status === "ready"'>
              <h2>Тетрис</h2>
              <p>Готов к игре?</p>
            </template>

            <template v-else-if='status === "paused"'>
              <h2>Пауза</h2>
              <p>Игра приостановлена</p>
            </template>

            <template v-else>
              <h2>Игра окончена</h2>
              <p>Ваш результат: {{ score.toLocaleString('ru-RU') }}</p>
            </template>

            <button
              class='btn btn-primary'
              @click='status === "paused" ? togglePause() : startGame()'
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
            <div class='h2 mb-0'>{{ best.toLocaleString('ru-RU') }}</div>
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
                  :class='{ filled: cell }'
                  :style='cell ? { backgroundColor: COLORS[cell] } : {}'
                />
              </div>
            </div>
          </div>
        </div>

        <div class='game-controls d-none d-md-block'>
          <div class='fw-semibold mb-3'>
            Управление
          </div>

          <div class='controls-list'>
            <div class='control-item'>
              <div class='control-keys'>
                <kbd><IconArrowLeft size='14' /></kbd>
                <kbd><IconArrowRight size='14' /></kbd>
              </div>
              <span>Движение</span>
            </div>

            <div class='control-item'>
              <div class='control-keys'>
                <kbd><IconArrowUp size='14' /></kbd>
              </div>
              <span>Поворот фигуры</span>
            </div>

            <div class='control-item'>
              <div class='control-keys'>
                <kbd><IconArrowDown size='14' /></kbd>
              </div>
              <span>Ускорить падение</span>
            </div>

            <div class='control-item'>
              <div class='control-keys'>
                <kbd>Space</kbd>
              </div>
              <span>Мгновенный сброс</span>
            </div>

            <div class='control-item'>
              <div class='control-keys'>
                <kbd>P</kbd>
              </div>
              <span>Пауза</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class='mobile-controls d-md-none'>
      <button class='btn btn-outline-secondary' aria-label='Влево' @click='move(-1, 0)'>
        <IconArrowLeft size='22' />
      </button>

      <button class='btn btn-outline-secondary' aria-label='Вниз' @click='softDrop'>
        <IconArrowDown size='22' />
      </button>

      <button class='btn btn-outline-secondary' aria-label='Вправо' @click='move(1, 0)'>
        <IconArrowRight size='22' />
      </button>

      <button class='btn btn-outline-secondary' aria-label='Повернуть' @click='rotate'>
        <IconRotateClockwise size='22' />
      </button>

      <button class='btn btn-primary' aria-label='Сбросить' @click='hardDrop'>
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
  flex: 0 1 340px;
  min-width: 0;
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
.next-cell.filled {
  border: 1px solid #ffffff35;
  box-shadow: inset 0 0 5px #00000025;
}

.game-row.clearing .game-cell {
  animation: line-clear 180ms ease-in forwards;
}

@keyframes line-clear {
  0% {
    opacity: 1;
    transform: scale(1);
    filter: brightness(1);
  }

  35% {
    opacity: 1;
    transform: scale(1.05);
    filter: brightness(2);
  }

  100% {
    opacity: 0;
    transform: scale(0.1);
    filter: brightness(2);
  }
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

.controls-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.control-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  color: var(--tblr-secondary);
}

.control-keys {
  display: flex;
  align-items: center;
  gap: 4px;
}

.control-keys kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 26px;
  padding: 0 7px;
  line-height: 1;
  font-size: 12px;
  font-weight: 600;
  color: var(--tblr-body-color);
  background: var(--tblr-bg-surface-secondary);
  border: 1px solid var(--tblr-border-color);
  border-radius: 5px;
  box-shadow: 0 2px 0 var(--tblr-border-color);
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
  /* без зума по двойному тапу при быстрых нажатиях */
  touch-action: manipulation;
}

@media (max-width: 480px) {
  .game-page {
    padding: 16px 8px;
  }

  .game-layout {
    gap: 10px;
  }

  .game-board-wrapper {
    flex-basis: 280px;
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