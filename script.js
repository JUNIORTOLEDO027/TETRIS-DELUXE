(function(){
  "use strict";

  /* =========================================================
     CONFIG & CONSTANTS
  ========================================================= */
  const COLS = 10;
  const ROWS = 20;
  const GAME_SECONDS_DEFAULT = 180; // 03:00

  const PALETTES = {
    classic: { I:'#00f0ff', O:'#f7ff2b', T:'#ff2bd6', S:'#39ff8a', Z:'#ff2b4d', J:'#2b6bff', L:'#ff7a1a' },
    sunset:  { I:'#ff7a1a', O:'#f7ff2b', T:'#ff2bd6', S:'#ff9e5c', Z:'#ff2b4d', J:'#ff4fa3', L:'#ffb347' },
    ocean:   { I:'#00f0ff', O:'#39ff8a', T:'#9b5cff', S:'#2be7ff', Z:'#2b6bff', J:'#1ac6ff', L:'#39ffd0' },
    mono:    { I:'#eafcff', O:'#c9d8dd', T:'#9fb6bd', S:'#7fa9b8', Z:'#4f6a72', J:'#35424a', L:'#5a7580' }
  };

  const SHAPES = {
    I: [[0,1],[1,1],[2,1],[3,1]],
    O: [[1,0],[2,0],[1,1],[2,1]],
    T: [[1,0],[0,1],[1,1],[2,1]],
    S: [[1,0],[2,0],[0,1],[1,1]],
    Z: [[0,0],[1,0],[1,1],[2,1]],
    J: [[0,0],[0,1],[1,1],[2,1]],
    L: [[2,0],[0,1],[1,1],[2,1]]
  };
  const ALL_TYPES = ['I','O','T','S','Z','J','L'];
  const SIMPLE_TYPES = ['I','O','T'];

  const DIFFICULTY = {
    easy:   { dropMs: 900, scoreMul: 1,   label:'Fácil' },
    normal: { dropMs: 650, scoreMul: 1.25,label:'Normal' },
    hard:   { dropMs: 420, scoreMul: 1.6, label:'Difícil' },
    insane: { dropMs: 240, scoreMul: 2.2, label:'Insano' }
  };

  /* =========================================================
     STATE
  ========================================================= */
  let palette = PALETTES.classic;
  let paletteKey = 'classic';
  let usesSimplePieces = false;
  let difficultyKey = 'normal';

  let grid = createEmptyGrid();
  let current = null;   // {type, cells:[[x,y]...], x, y, rotation}
  let nextType = null;
  let score = 0;
  let lines = 0;
  let level = 1;
  let timeLeft = GAME_SECONDS_DEFAULT;

  let isRunning = false;
  let isPaused = false;
  let isGameOver = false;

  let dropTimerId = null;
  let clockTimerId = null;
  let cellSize = 28;

  /* =========================================================
     DOM
  ========================================================= */
  const boardCanvas = document.getElementById('boardCanvas');
  const boardCtx = boardCanvas.getContext('2d');
  const nextCanvas = document.getElementById('nextCanvas');
  const nextCtx = nextCanvas.getContext('2d');
  const boardOverlay = document.getElementById('boardOverlay');
  const overlaySub = document.getElementById('overlaySub');

  const scoreVal = document.getElementById('scoreVal');
  const linesVal = document.getElementById('linesVal');
  const levelVal = document.getElementById('levelVal');
  const timeVal = document.getElementById('timeVal');

  const btnStart = document.getElementById('btnStart');
  const btnPause = document.getElementById('btnPause');
  const btnReset = document.getElementById('btnReset');

  const difficultySelect = document.getElementById('difficultySelect');
  const simplePiecesToggle = document.getElementById('simplePiecesToggle');
  const paletteRow = document.getElementById('paletteRow');

  /* =========================================================
     GRID / PIECE HELPERS
  ========================================================= */
  function createEmptyGrid(){
    return Array.from({length: ROWS}, () => Array(COLS).fill(null));
  }

  function pickType(){
    const pool = usesSimplePieces ? SIMPLE_TYPES : ALL_TYPES;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function spawnPiece(){
    const type = nextType || pickType();
    nextType = pickType();
    const cells = SHAPES[type].map(([x,y]) => [x,y]);
    const piece = { type, cells, x: Math.floor(COLS/2) - 2, y: -1, rotation:0 };
    drawNext();
    return piece;
  }

  function absoluteCells(piece){
    return piece.cells.map(([x,y]) => [piece.x + x, piece.y + y]);
  }

  function collides(piece, dx, dy, cells){
    const testCells = cells || piece.cells;
    for (const [x,y] of testCells){
      const nx = piece.x + x + dx;
      const ny = piece.y + y + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && grid[ny][nx]) return true;
    }
    return false;
  }

  function rotateCells(cells, type){
    if (type === 'O') return cells.map(c => [...c]);
    // rotate around approximate center (1,1) for 3x3 pieces, (1.5,1.5) for I
    const cx = type === 'I' ? 1.5 : 1;
    const cy = type === 'I' ? 1.5 : 1;
    return cells.map(([x,y]) => {
      const rx = cx + (y - cy);
      const ry = cy - (x - cx);
      return [Math.round(rx), Math.round(ry)];
    });
  }

  function tryRotate(){
    if (!current || isPaused || !isRunning || isGameOver) return;
    const rotated = rotateCells(current.cells, current.type);
    const kicks = [0, -1, 1, -2, 2];
    for (const k of kicks){
      if (!collides(current, k, 0, rotated)){
        current.cells = rotated;
        current.x += k;
        render();
        return;
      }
    }
  }

  function tryMove(dx, dy){
    if (!current || isPaused || !isRunning || isGameOver) return false;
    if (!collides(current, dx, dy)){
      current.x += dx;
      current.y += dy;
      render();
      return true;
    }
    return false;
  }

  function hardDrop(){
    if (!current || isPaused || !isRunning || isGameOver) return;
    let dist = 0;
    while (!collides(current, 0, dist+1)) dist++;
    current.y += dist;
    score += dist * 2;
    lockPiece();
  }

  function softDrop(){
    if (!tryMove(0,1)){
      lockPiece();
    } else {
      score += 1;
      updateStats();
    }
  }

  function lockPiece(){
    const cells = absoluteCells(current);
    for (const [x,y] of cells){
      if (y < 0){
        triggerGameOver();
        return;
      }
      grid[y][x] = { type: current.type, color: palette[current.type] };
    }
    clearLines();
    current = spawnPiece();
    if (collides(current, 0, 0)){
      triggerGameOver();
      return;
    }
    updateStats();
    render();
  }

  function clearLines(){
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--){
      if (grid[y].every(cell => cell)){
        grid.splice(y, 1);
        grid.unshift(Array(COLS).fill(null));
        cleared++;
        y++; // re-check same index after shift
      }
    }
    if (cleared > 0){
      const base = [0, 100, 300, 500, 800][cleared] || 1000;
      const mul = DIFFICULTY[difficultyKey].scoreMul;
      score += Math.round(base * mul * level);
      lines += cleared;
      const newLevel = Math.floor(lines / 10) + 1;
      if (newLevel !== level){
        level = newLevel;
        restartDropTimer();
      }
    }
  }

  /* =========================================================
     RENDER
  ========================================================= */
  function resizeCanvas(){
    const wrap = boardCanvas.parentElement;
    const maxW = Math.min(wrap.clientWidth - 8, 400);
    const availH = window.innerHeight * 0.62;
    cellSize = Math.floor(Math.min(maxW / COLS, availH / ROWS));
    cellSize = Math.max(cellSize, 14);
    boardCanvas.width = cellSize * COLS;
    boardCanvas.height = cellSize * ROWS;
    boardCanvas.style.setProperty('--cell', cellSize + 'px');
    boardCanvas.style.setProperty('--cell', cellSize+'px');
    document.documentElement.style.setProperty('--cell', cellSize+'px');
    render();
  }

  function drawCell(ctx, x, y, size, color){
    const pad = 1.5;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fillRect(x*size+pad, y*size+pad, size-pad*2, size-pad*2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x*size+pad, y*size+pad, size-pad*2, size-pad*2);
  }

  function render(){
    boardCtx.clearRect(0,0,boardCanvas.width, boardCanvas.height);
    // locked cells
    for (let y=0;y<ROWS;y++){
      for (let x=0;x<COLS;x++){
        const cell = grid[y][x];
        if (cell) drawCell(boardCtx, x, y, cellSize, cell.color);
      }
    }
    // ghost piece
    if (current){
      let dist = 0;
      while (!collides(current, 0, dist+1)) dist++;
      boardCtx.globalAlpha = 0.18;
      for (const [x,y] of absoluteCells(current)){
        const gy = y + dist;
        if (gy >= 0) drawCell(boardCtx, x, gy, cellSize, palette[current.type]);
      }
      boardCtx.globalAlpha = 1;
      // active piece
      for (const [x,y] of absoluteCells(current)){
        if (y >= 0) drawCell(boardCtx, x, y, cellSize, palette[current.type]);
      }
    }
  }

  function drawNext(){
    nextCtx.clearRect(0,0,nextCanvas.width, nextCanvas.height);
    if (!nextType) return;
    const cells = SHAPES[nextType];
    const size = 24;
    const xs = cells.map(c=>c[0]), ys = cells.map(c=>c[1]);
    const w = (Math.max(...xs)-Math.min(...xs)+1) * size;
    const h = (Math.max(...ys)-Math.min(...ys)+1) * size;
    const offX = (nextCanvas.width - w)/2 - Math.min(...xs)*size;
    const offY = (nextCanvas.height - h)/2 - Math.min(...ys)*size;
    nextCtx.save();
    nextCtx.translate(offX, offY);
    for (const [x,y] of cells){
      drawCell(nextCtx, x, y, size, palette[nextType]);
    }
    nextCtx.restore();
  }

  function updateStats(){
    scoreVal.textContent = score;
    linesVal.textContent = lines;
    levelVal.textContent = level;
    const m = Math.floor(timeLeft/60).toString().padStart(2,'0');
    const s = Math.floor(timeLeft%60).toString().padStart(2,'0');
    timeVal.textContent = `${m}:${s}`;
  }

  /* =========================================================
     GAME LOOP / TIMERS
  ========================================================= */
  function restartDropTimer(){
    if (dropTimerId) clearInterval(dropTimerId);
    const base = DIFFICULTY[difficultyKey].dropMs;
    const speed = Math.max(90, base - (level-1)*45);
    dropTimerId = setInterval(() => {
      if (!isPaused && isRunning && !isGameOver) softDrop();
    }, speed);
  }

  function startClock(){
    if (clockTimerId) clearInterval(clockTimerId);
    clockTimerId = setInterval(() => {
      if (isPaused || !isRunning || isGameOver) return;
      timeLeft--;
      updateStats();
      if (timeLeft <= 0){
        triggerGameOver(true);
      }
    }, 1000);
  }

  function triggerGameOver(timeUp){
    isGameOver = true;
    isRunning = false;
    if (dropTimerId) clearInterval(dropTimerId);
    if (clockTimerId) clearInterval(clockTimerId);
    boardOverlay.classList.remove('hidden');
    boardOverlay.querySelector('.overlay-title').textContent = timeUp ? '⏱ TIEMPO AGOTADO' : '☠ GAME OVER';
    overlaySub.textContent = `Puntaje final: ${score} · Presiona REINICIAR para volver a jugar`;
    btnStart.disabled = false;
    btnStart.textContent = '▶ INICIAR';
    btnPause.disabled = true;
  }

  /* =========================================================
     CONTROLS
  ========================================================= */
  function startGame(){
    if (isRunning && !isGameOver) return;
    grid = createEmptyGrid();
    score = 0; lines = 0; level = 1;
    timeLeft = GAME_SECONDS_DEFAULT;
    isGameOver = false;
    isPaused = false;
    isRunning = true;
    nextType = pickType();
    current = spawnPiece();
    boardOverlay.classList.add('hidden');
    btnStart.textContent = '▶ REANUDAR';
    btnStart.disabled = true;
    btnPause.disabled = false;
    btnPause.textContent = '❚❚ PAUSA';
    updateStats();
    render();
    restartDropTimer();
    startClock();
  }

  function togglePause(){
    if (!isRunning || isGameOver) return;
    isPaused = !isPaused;
    btnPause.textContent = isPaused ? '▶ CONTINUAR' : '❚❚ PAUSA';
    boardOverlay.classList.toggle('hidden', !isPaused);
    if (isPaused){
      boardOverlay.querySelector('.overlay-title').textContent = '❚❚ PAUSA';
      overlaySub.textContent = 'Presiona PAUSA o "P" para continuar';
    }
  }

  function resetGame(){
    if (dropTimerId) clearInterval(dropTimerId);
    if (clockTimerId) clearInterval(clockTimerId);
    grid = createEmptyGrid();
    current = null;
    nextType = null;
    score = 0; lines = 0; level = 1;
    timeLeft = GAME_SECONDS_DEFAULT;
    isRunning = false; isPaused = false; isGameOver = false;
    updateStats();
    render();
    nextCtx.clearRect(0,0,nextCanvas.width,nextCanvas.height);
    boardOverlay.classList.remove('hidden');
    boardOverlay.querySelector('.overlay-title').textContent = '* TETRIS DELUXE *';
    overlaySub.textContent = 'Presiona INICIAR o ESPACIO';
    btnStart.disabled = false;
    btnStart.textContent = '▶ INICIAR';
    btnPause.disabled = true;
  }

  /* keyboard */
  document.addEventListener('keydown', (e) => {
    if (['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','z','x','Z','X','p','P'].includes(e.key)){
      e.preventDefault();
    }
    if (e.key === ' '){
      if (!isRunning) { startGame(); return; }
      hardDrop();
      return;
    }
    if (e.key === 'p' || e.key === 'P'){ togglePause(); return; }
    if (!isRunning || isPaused || isGameOver) return;
    switch(e.key){
      case 'ArrowLeft': tryMove(-1,0); break;
      case 'ArrowRight': tryMove(1,0); break;
      case 'ArrowDown': softDrop(); break;
      case 'ArrowUp': tryRotate(); break;
      case 'z': case 'Z': tryRotate(); break;
      case 'x': case 'X': tryRotate(); break;
    }
  });

  /* buttons */
  btnStart.addEventListener('click', startGame);
  btnPause.addEventListener('click', togglePause);
  btnReset.addEventListener('click', resetGame);

  /* touch on-screen buttons */
  function bindHold(el, fn){
    el.addEventListener('click', fn);
    el.addEventListener('touchstart', (e)=>{ e.preventDefault(); fn(); }, {passive:false});
  }
  bindHold(document.getElementById('btnLeft'), ()=>tryMove(-1,0));
  bindHold(document.getElementById('btnRight'), ()=>tryMove(1,0));
  bindHold(document.getElementById('btnDown'), ()=>softDrop());
  bindHold(document.getElementById('btnCCW'), ()=>tryRotate());
  bindHold(document.getElementById('btnCW'), ()=>tryRotate());
  bindHold(document.getElementById('btnDrop'), ()=>hardDrop());

  /* mouse drag on board: drag horizontally to move, click (no-drag) to rotate */
  (function initMouseBoardControls(){
    let dragStartX = null;
    let lastStepX = null;
    let moved = false;

    boardCanvas.addEventListener('mousedown', (e) => {
      dragStartX = e.clientX;
      lastStepX = e.clientX;
      moved = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (dragStartX === null) return;
      const delta = e.clientX - lastStepX;
      const threshold = cellSize * 0.9;
      if (Math.abs(delta) >= threshold){
        const dir = delta > 0 ? 1 : -1;
        tryMove(dir, 0);
        lastStepX = e.clientX;
        moved = true;
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (dragStartX !== null && !moved){
        tryRotate();
      }
      dragStartX = null; lastStepX = null;
    });

    // touch drag directly on the board too
    let touchStartX = null, touchLastX = null, touchMoved = false;
    boardCanvas.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      touchStartX = t.clientX; touchLastX = t.clientX; touchMoved = false;
    }, {passive:true});
    boardCanvas.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      const delta = t.clientX - touchLastX;
      const threshold = cellSize * 0.9;
      if (Math.abs(delta) >= threshold){
        const dir = delta > 0 ? 1 : -1;
        tryMove(dir, 0);
        touchLastX = t.clientX;
        touchMoved = true;
      }
    }, {passive:true});
    boardCanvas.addEventListener('touchend', () => {
      if (touchStartX !== null && !touchMoved){
        tryRotate();
      }
      touchStartX = null;
    });
  })();

  /* palette selector */
  paletteRow.addEventListener('click', (e) => {
    const sw = e.target.closest('.palette-swatch');
    if (!sw) return;
    paletteRow.querySelectorAll('.palette-swatch').forEach(s => s.classList.remove('active'));
    sw.classList.add('active');
    paletteKey = sw.dataset.palette;
    palette = PALETTES[paletteKey];
    render();
    drawNext();
  });

  /* difficulty selector */
  difficultySelect.addEventListener('change', () => {
    difficultyKey = difficultySelect.value;
    if (isRunning) restartDropTimer();
  });

  /* simple pieces toggle */
  simplePiecesToggle.addEventListener('change', () => {
    usesSimplePieces = simplePiecesToggle.checked;
  });

  window.addEventListener('resize', resizeCanvas);

  /* init */
  resizeCanvas();
  updateStats();
})();
