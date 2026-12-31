(() => {
'use strict';

        /**
         * Complete Updated Arduino C++ Firmware Source (galaga_16x16_v5.ino)
         */
        const ARDUINO_CPP_CODE = [
            '// --- Required Libraries ---',
            '#include <Arduino.h>',
            '#include <stdint.h>',
            '#include <Adafruit_NeoPixel.h>',
            '',
            '// --- Hardware & Pin Definitions ---',
            '#define MATRIX_PIN    6',
            '#define MATRIX_WIDTH  16',
            '#define MATRIX_HEIGHT 16',
            '#define NUM_PIXELS    (MATRIX_WIDTH * MATRIX_HEIGHT)',
            '',
            '// Set to true if your 16x16 matrix zig-zags on odd rows (fixes mirrored/backwards letters!)',
            '// Set to false if every row wires left-to-right progressively.',
            '#define SERPENTINE_LAYOUT true',
            '',
            '// Set to true if Pixel (0,0) on your physical LED matrix is at the TOP-RIGHT instead of TOP-LEFT.',
            '// This keeps "BUTTON TO START" reading left-to-right while scrolling in from the right edge!',
            '#define FLIP_X_AXIS true',
            '',
            '#define PIN_JOYSTICK_X A0       // Parallax Joystick L/R',
            '#define PIN_FIRE       4        // Tactile fire button (2 wires: Pin 4 & GND)',
            '',
            '// Calibration for Parallax Rev B Joystick (Center ~512)',
            '#define JOYSTICK_THRESHOLD_LEFT  400',
            '#define JOYSTICK_THRESHOLD_RIGHT 600',
            '',
            'Adafruit_NeoPixel matrix = Adafruit_NeoPixel(NUM_PIXELS, MATRIX_PIN, NEO_GRB + NEO_KHZ800);',
            '',
            '// --- Game Colors (RGB) ---',
            'const uint32_t COLOR_OFF        = matrix.Color(0, 0, 0);',
            'const uint32_t COLOR_PLAYER     = matrix.Color(0, 255, 100);  // Cyan/Green 1x1 Ship',
            'const uint32_t COLOR_BULLET     = matrix.Color(255, 255, 0);  // Yellow Laser',
            'const uint32_t COLOR_ENEMY_SHOT = matrix.Color(255, 105, 0);  // Orange Enemy Plasma Shot',
            'const uint32_t COLOR_ENEMY1     = matrix.Color(255, 0, 0);    // Red Enemy',
            'const uint32_t COLOR_ENEMY2     = matrix.Color(255, 0, 255);  // Magenta Enemy',
            'const uint32_t COLOR_SHIELD     = matrix.Color(0, 150, 255);  // Solid Blue Shield',
            'const uint32_t COLOR_ATTRACT    = matrix.Color(0, 210, 255);  // Cyan Attract Text',
            '',
            '// --- Structs ---',
            'struct Player {',
            '  int x;',
            '  int y;',
            '};',
            '',
            '#define MAX_BULLETS 3',
            'struct Bullet {',
            '  int x;',
            '  int y;',
            '  bool active;',
            '};',
            '',
            '#define MAX_ENEMY_BULLETS 2',
            'struct EnemyBullet {',
            '  int x;',
            '  int y;',
            '  bool active;',
            '};',
            '',
            '#define MAX_ENEMIES 4',
            'struct Enemy {',
            '  int x;',
            '  int y;',
            '  bool active;',
            '  int type;',
            '};',
            '',
            'struct ShieldPixel {',
            '  int x;',
            '  int y;',
            '  bool active;',
            '};',
            '',
            '// --- Game State Objects ---',
            'Player player = {7, 15}; // Single 1x1 ship at bottom row (Y = 15)',
            'Bullet bullets[MAX_BULLETS];',
            'EnemyBullet enemyBullets[MAX_ENEMY_BULLETS];',
            'Enemy enemies[MAX_ENEMIES];',
            '',
            '// 3 Deteriorating Shields, each 3 pixels wide (1x3 lines)',
            '#define NUM_SHIELDS 3',
            '#define SHIELD_WIDTH 3',
            'ShieldPixel shields[NUM_SHIELDS * SHIELD_WIDTH];',
            '',
            'unsigned long lastEnemyTime = 0;',
            'unsigned long lastEnemyShotStep = 0;',
            'unsigned long lastEnemyFireCheck = 0;',
            'unsigned long lastMoveTime = 0;',
            'unsigned long lastFireTime = 0;',
            'int enemyMoveInterval = 1100; // Slower descent speed (1100ms per step)',
            'int enemyZigZagDir = 1;       // Current horizontal step direction (-1, 0, or 1)',
            'int zigZagStepsLeft = 2;      // Steps remaining in current zig-zag streak',
            'int score = 0;',
            'int wave = 1;',
            'bool gameOver = false;',
            '',
            '// --- Crisp 3x5 Bitmap Font (Left-to-Right Columns) ---',
            'const uint8_t FONT_3X5[][3] = {',
            '  {0x1F, 0x05, 0x1F}, // A (0)',
            '  {0x1F, 0x15, 0x0A}, // B (1)',
            '  {0x1F, 0x11, 0x11}, // C (2)',
            '  {0x1F, 0x11, 0x0E}, // D (3)',
            '  {0x1F, 0x15, 0x11}, // E (4)',
            '  {0x0E, 0x11, 0x1D}, // G (5)',
            '  {0x11, 0x1F, 0x11}, // I (6)',
            '  {0x1F, 0x10, 0x10}, // L (7)',
            '  {0x1F, 0x02, 0x1F}, // M (8)',
            '  {0x1F, 0x04, 0x1F}, // N (9)',
            '  {0x1F, 0x11, 0x1F}, // O (10)',
            '  {0x1F, 0x05, 0x07}, // P (11)',
            '  {0x1F, 0x0D, 0x17}, // R (12)',
            '  {0x17, 0x15, 0x1D}, // S (13)',
            '  {0x01, 0x1F, 0x01}, // T (14)',
            '  {0x1F, 0x10, 0x1F}, // U (15)',
            '  {0x0F, 0x10, 0x0F}, // V (16)',
            '  {0x1F, 0x11, 0x1F}, // 0 (17)',
            '  {0x00, 0x1F, 0x00}, // 1 (18)',
            '  {0x1D, 0x15, 0x17}, // 2 (19)',
            '  {0x15, 0x15, 0x1F}, // 3 (20)',
            '  {0x07, 0x04, 0x1F}, // 4 (21)',
            '  {0x17, 0x15, 0x1D}, // 5 (22)',
            '  {0x1F, 0x15, 0x1D}, // 6 (23)',
            '  {0x01, 0x01, 0x1F}, // 7 (24)',
            '  {0x1F, 0x15, 0x1F}, // 8 (25)',
            '  {0x17, 0x15, 0x1F}, // 9 (26)',
            '  {0x00, 0x0A, 0x00}, // : (27)',
            '  {0x00, 0x00, 0x00}  // SPACE (28)',
            '};',
            '',
            'int getCharIndex(char c) {',
            '  switch (c) {',
            '    case \'A\': return 0;  case \'B\': return 1;  case \'C\': return 2;',
            '    case \'D\': return 3;  case \'E\': return 4;  case \'G\': return 5;',
            '    case \'I\': return 6;  case \'L\': return 7;  case \'M\': return 8;',
            '    case \'N\': return 9;  case \'O\': return 10; case \'P\': return 11;',
            '    case \'R\': return 12; case \'S\': return 13; case \'T\': return 14;',
            '    case \'U\': return 15; case \'V\': return 16;',
            '    case \'0\': return 17; case \'1\': return 18; case \'2\': return 19;',
            '    case \'3\': return 20; case \'4\': return 21; case \'5\': return 22;',
            '    case \'6\': return 23; case \'7\': return 24; case \'8\': return 25;',
            '    case \'9\': return 26; case \':\': return 27; default:  return 28;',
            '  }',
            '}',
            '',
            '// --- Helper Functions ---',
            'int getPixelIndex(int x, int y) {',
            '  if (x < 0 || x >= MATRIX_WIDTH || y < 0 || y >= MATRIX_HEIGHT) {',
            '    return -1;',
            '  }',
            '  int mappedX = FLIP_X_AXIS ? (MATRIX_WIDTH - 1 - x) : x;',
            '  if (SERPENTINE_LAYOUT && (y % 2 == 1)) {',
            '    return (y * MATRIX_WIDTH) + (MATRIX_WIDTH - 1 - mappedX);',
            '  }',
            '  return (y * MATRIX_WIDTH) + mappedX;',
            '}',
            '',
            'void setPixel(int x, int y, uint32_t color) {',
            '  int idx = getPixelIndex(x, y);',
            '  if (idx != -1) {',
            '    matrix.setPixelColor(idx, color);',
            '  }',
            '}',
            '',
            '// Renders text left-to-right across the matrix cleanly',
            'void drawTextAt(const String& text, int scrollX, int startY, uint32_t color) {',
            '  for (int i = 0; i < (int)text.length(); i++) {',
            '    int charIdx = getCharIndex(text[i]);',
            '    int charX = scrollX + (i * 4);',
            '    if (charX > MATRIX_WIDTH || charX + 3 < 0) continue;',
            '',
            '    for (int col = 0; col < 3; col++) {',
            '      uint8_t colData = FONT_3X5[charIdx][col];',
            '      for (int row = 0; row < 5; row++) {',
            '        if (colData & (1 << row)) {',
            '          setPixel(charX + col, startY + row, color);',
            '        }',
            '      }',
            '    }',
            '  }',
            '}',
            '',
            '// Scroll "BUTTON TO START" right-to-left until the Fire button is pressed',
            'void waitForButtonToStart() {',
            '  String msg = "BUTTON TO START";',
            '  int msgWidth = msg.length() * 4;',
            '',
            '  while (true) {',
            '    for (int scrollX = MATRIX_WIDTH; scrollX >= -msgWidth; scrollX--) {',
            '      matrix.clear();',
            '      drawTextAt(msg, scrollX, 5, COLOR_ATTRACT);',
            '      matrix.show();',
            '',
            '      unsigned long frameStart = millis();',
            '      while (millis() - frameStart < 75) {',
            '        if (digitalRead(PIN_FIRE) == LOW) {',
            '          delay(200); // Debounce before starting game',
            '          return;',
            '        }',
            '      }',
            '    }',
            '  }',
            '}',
            '',
            '// Scroll "LVL X COMPLETED  SCORE: XXX" right-to-left cleanly',
            'void showLevelCompleteBanner(int completedWave, int currentScore) {',
            '  String msg = "LVL " + String(completedWave) + " COMPLETED  SCORE: " + String(currentScore);',
            '  int msgWidth = msg.length() * 4;',
            '',
            '  for (int scrollX = MATRIX_WIDTH; scrollX >= -msgWidth; scrollX--) {',
            '    matrix.clear();',
            '    drawTextAt(msg, scrollX, 5, COLOR_PLAYER);',
            '    matrix.show();',
            '    delay(65);',
            '  }',
            '}',
            '',
            '// 1.5s solid red screen -> clear board -> scroll "GAME OVER" right-to-left',
            'void showGameOverScreen() {',
            '  // 1. Solid red screen for 1.5 seconds',
            '  for (int i = 0; i < NUM_PIXELS; i++) {',
            '    matrix.setPixelColor(i, COLOR_ENEMY1);',
            '  }',
            '  matrix.show();',
            '  delay(1500);',
            '',
            '  // 2. Clear the board completely',
            '  matrix.clear();',
            '  matrix.show();',
            '  delay(200);',
            '',
            '  // 3. Scroll "GAME OVER" right-to-left until Fire button is pressed',
            '  String msg = "GAME OVER";',
            '  int msgWidth = msg.length() * 4;',
            '',
            '  while (true) {',
            '    for (int scrollX = MATRIX_WIDTH; scrollX >= -msgWidth; scrollX--) {',
            '      matrix.clear();',
            '      drawTextAt(msg, scrollX, 5, COLOR_ENEMY1);',
            '      matrix.show();',
            '',
            '      unsigned long frameStart = millis();',
            '      while (millis() - frameStart < 80) {',
            '        if (digitalRead(PIN_FIRE) == LOW) {',
            '          delay(200);',
            '          return;',
            '        }',
            '      }',
            '    }',
            '  }',
            '}',
            '',
            '// Initialize 3 evenly-spaced 1x3 deteriorating shields on row Y = 13',
            'void initShields() {',
            '  int shieldStartX[NUM_SHIELDS] = {2, 6, 10};',
            '  int idx = 0;',
            '  for (int s = 0; s < NUM_SHIELDS; s++) {',
            '    for (int w = 0; w < SHIELD_WIDTH; w++) {',
            '      shields[idx].x = shieldStartX[s] + w;',
            '      shields[idx].y = 13;',
            '      shields[idx].active = true;',
            '      idx++;',
            '    }',
            '  }',
            '}',
            '',
            'void spawnEnemyWave() {',
            '  int spawnPositions[MAX_ENEMIES] = {3, 6, 9, 12};',
            '  for (int i = 0; i < MAX_ENEMIES; i++) {',
            '    enemies[i].x = spawnPositions[i];',
            '    enemies[i].y = 1;',
            '    enemies[i].active = true;',
            '    enemies[i].type = (i % 2) + 1;',
            '  }',
            '  enemyZigZagDir = (random(0, 2) == 0) ? -1 : 1;',
            '  zigZagStepsLeft = random(1, 4);',
            '}',
            '',
            'void resetGame() {',
            '  score = 0;',
            '  wave = 1;',
            '  enemyMoveInterval = 1100;',
            '  player.x = 7;',
            '  player.y = 15;',
            '  gameOver = false;',
            '',
            '  for (int i = 0; i < MAX_BULLETS; i++) bullets[i].active = false;',
            '  for (int i = 0; i < MAX_ENEMY_BULLETS; i++) enemyBullets[i].active = false;',
            '  initShields();',
            '  spawnEnemyWave();',
            '}',
            '',
            '// --- Setup ---',
            'void setup() {',
            '  Serial.begin(9600);',
            '  pinMode(PIN_FIRE, INPUT_PULLUP);',
            '  randomSeed(analogRead(A1));',
            '',
            '  matrix.begin();',
            '  matrix.setBrightness(40);',
            '',
            '  waitForButtonToStart();',
            '  resetGame();',
            '}',
            '',
            '// --- Main Loop ---',
            'void loop() {',
            '  unsigned long currentTime = millis();',
            '',
            '  if (gameOver) {',
            '    showGameOverScreen();',
            '    resetGame();',
            '    return;',
            '  }',
            '',
            '  // 1. Read Joystick X-Axis',
            '  if (currentTime - lastMoveTime > 90) {',
            '    int xVal = analogRead(PIN_JOYSTICK_X);',
            '    if (xVal < JOYSTICK_THRESHOLD_LEFT && player.x > 0) {',
            '      player.x--;',
            '      lastMoveTime = currentTime;',
            '    } else if (xVal > JOYSTICK_THRESHOLD_RIGHT && player.x < MATRIX_WIDTH - 1) {',
            '      player.x++;',
            '      lastMoveTime = currentTime;',
            '    }',
            '  }',
            '',
            '  // 2. Read Fire Button (Single-Origin Shot Directly Above Ship)',
            '  if (digitalRead(PIN_FIRE) == LOW && (currentTime - lastFireTime > 260)) {',
            '    for (int i = 0; i < MAX_BULLETS; i++) {',
            '      if (!bullets[i].active) {',
            '        bullets[i].x = player.x;',
            '        bullets[i].y = player.y - 1;',
            '        bullets[i].active = true;',
            '        lastFireTime = currentTime;',
            '        break;',
            '      }',
            '    }',
            '  }',
            '',
            '  // 3. Move Player Bullets Upward & Check Collisions',
            '  for (int i = 0; i < MAX_BULLETS; i++) {',
            '    if (bullets[i].active) {',
            '      bullets[i].y--;',
            '      if (bullets[i].y < 0) {',
            '        bullets[i].active = false;',
            '        continue;',
            '      }',
            '',
            '      // Check collision against 1x3 Shield pixels',
            '      for (int s = 0; s < NUM_SHIELDS * SHIELD_WIDTH; s++) {',
            '        if (shields[s].active && bullets[i].x == shields[s].x && bullets[i].y == shields[s].y) {',
            '          shields[s].active = false;',
            '          bullets[i].active = false;',
            '          break;',
            '        }',
            '      }',
            '      if (!bullets[i].active) continue;',
            '',
            '      // Check collision against Enemies',
            '      for (int j = 0; j < MAX_ENEMIES; j++) {',
            '        if (enemies[j].active && bullets[i].x == enemies[j].x && bullets[i].y == enemies[j].y) {',
            '          enemies[j].active = false;',
            '          bullets[i].active = false;',
            '          score += 10;',
            '          break;',
            '        }',
            '      }',
            '    }',
            '  }',
            '',
            '  // 4. Random Enemy Firing',
            '  if (currentTime - lastEnemyFireCheck > 650) {',
            '    lastEnemyFireCheck = currentTime;',
            '    if (random(0, 100) < 35) {',
            '      int activeIndices[MAX_ENEMIES];',
            '      int activeCount = 0;',
            '      for (int j = 0; j < MAX_ENEMIES; j++) {',
            '        if (enemies[j].active && enemies[j].y < 14) activeIndices[activeCount++] = j;',
            '      }',
            '      if (activeCount > 0) {',
            '        int shooter = activeIndices[random(0, activeCount)];',
            '        for (int b = 0; b < MAX_ENEMY_BULLETS; b++) {',
            '          if (!enemyBullets[b].active) {',
            '            enemyBullets[b].x = enemies[shooter].x;',
            '            enemyBullets[b].y = enemies[shooter].y + 1;',
            '            enemyBullets[b].active = true;',
            '            break;',
            '          }',
            '        }',
            '      }',
            '    }',
            '  }',
            '',
            '  // 5. Move Enemy Shots Downward (Destroys Barriers & Hits Player)',
            '  if (currentTime - lastEnemyShotStep > 220) {',
            '    lastEnemyShotStep = currentTime;',
            '    for (int b = 0; b < MAX_ENEMY_BULLETS; b++) {',
            '      if (enemyBullets[b].active) {',
            '        enemyBullets[b].y++;',
            '        if (enemyBullets[b].y >= MATRIX_HEIGHT) {',
            '          enemyBullets[b].active = false;',
            '          continue;',
            '        }',
            '',
            '        // Check barrier hit',
            '        for (int s = 0; s < NUM_SHIELDS * SHIELD_WIDTH; s++) {',
            '          if (shields[s].active && enemyBullets[b].x == shields[s].x && enemyBullets[b].y == shields[s].y) {',
            '            shields[s].active = false;',
            '            enemyBullets[b].active = false;',
            '            break;',
            '          }',
            '        }',
            '        if (!enemyBullets[b].active) continue;',
            '',
            '        // Check player ship hit',
            '        if (enemyBullets[b].x == player.x && enemyBullets[b].y == player.y) {',
            '          enemyBullets[b].active = false;',
            '          gameOver = true;',
            '        }',
            '      }',
            '    }',
            '  }',
            '',
            '  // 6. Less Predictable Zig-Zag Enemy Descent & Shield Overlap Destruction',
            '  if (currentTime - lastEnemyTime > (unsigned long)enemyMoveInterval) {',
            '    lastEnemyTime = currentTime;',
            '',
            '    if (zigZagStepsLeft <= 0) {',
            '      int roll = random(0, 5);',
            '      if (roll < 2) enemyZigZagDir = -1;',
            '      else if (roll < 4) enemyZigZagDir = 1;',
            '      else enemyZigZagDir = 0;',
            '      zigZagStepsLeft = random(1, 4);',
            '    }',
            '',
            '    int shiftX = enemyZigZagDir;',
            '    for (int i = 0; i < MAX_ENEMIES; i++) {',
            '      if (enemies[i].active) {',
            '        if (enemies[i].x + shiftX < 0 || enemies[i].x + shiftX >= MATRIX_WIDTH) {',
            '          enemyZigZagDir = -enemyZigZagDir;',
            '          shiftX = enemyZigZagDir;',
            '          break;',
            '        }',
            '      }',
            '    }',
            '    zigZagStepsLeft--;',
            '',
            '    bool anyEnemyLeft = false;',
            '    for (int i = 0; i < MAX_ENEMIES; i++) {',
            '      if (enemies[i].active) {',
            '        anyEnemyLeft = true;',
            '        enemies[i].x = constrain(enemies[i].x + shiftX, 0, MATRIX_WIDTH - 1);',
            '        enemies[i].y++;',
            '',
            '        // Destroy any shield pixel overlapped by descending enemies',
            '        for (int s = 0; s < NUM_SHIELDS * SHIELD_WIDTH; s++) {',
            '          if (shields[s].active && shields[s].x == enemies[i].x && shields[s].y == enemies[i].y) {',
            '            shields[s].active = false;',
            '          }',
            '        }',
            '',
            '        if (enemies[i].y >= player.y) {',
            '          gameOver = true;',
            '        }',
            '      }',
            '    }',
            '',
            '    if (!anyEnemyLeft && !gameOver) {',
            '      int finishedWave = wave;',
            '      wave++;',
            '      if (enemyMoveInterval > 550) enemyMoveInterval -= 100;',
            '      for (int i = 0; i < MAX_BULLETS; i++) bullets[i].active = false;',
            '      for (int b = 0; b < MAX_ENEMY_BULLETS; b++) enemyBullets[b].active = false;',
            '      showLevelCompleteBanner(finishedWave, score);',
            '      spawnEnemyWave();',
            '    }',
            '  }',
            '',
            '  // 7. Render Everything to the 16x16 Matrix',
            '  matrix.clear();',
            '  for (int s = 0; s < NUM_SHIELDS * SHIELD_WIDTH; s++) {',
            '    if (shields[s].active) setPixel(shields[s].x, shields[s].y, COLOR_SHIELD);',
            '  }',
            '  setPixel(player.x, player.y, COLOR_PLAYER);',
            '  for (int i = 0; i < MAX_BULLETS; i++) {',
            '    if (bullets[i].active) setPixel(bullets[i].x, bullets[i].y, COLOR_BULLET);',
            '  }',
            '  for (int b = 0; b < MAX_ENEMY_BULLETS; b++) {',
            '    if (enemyBullets[b].active) setPixel(enemyBullets[b].x, enemyBullets[b].y, COLOR_ENEMY_SHOT);',
            '  }',
            '  for (int i = 0; i < MAX_ENEMIES; i++) {',
            '    if (enemies[i].active) {',
            '      uint32_t col = (enemies[i].type == 1) ? COLOR_ENEMY1 : COLOR_ENEMY2;',
            '      setPixel(enemies[i].x, enemies[i].y, col);',
            '    }',
            '  }',
            '  matrix.show();',
            '  delay(45);',
            '}'
        ].join('\n');

        // --- Simulator Constants & State ---
        const MATRIX_WIDTH = 16;
        const MATRIX_HEIGHT = 16;
        const MAX_BULLETS = 3;
        const MAX_ENEMY_BULLETS = 2;
        const MAX_ENEMIES = 4;

        let gameState = 'ATTRACT'; // 'ATTRACT', 'PLAYING', 'LEVEL_COMPLETE', 'DEATH_FLASH', 'GAME_OVER'
        let score = 0;
        let wave = 1;
        let enemyMoveInterval = 1100;
        let enemyZigZagDir = 1;
        let zigZagStepsLeft = 2;

        let player = { x: 7, y: 15 };
        let bullets = [];
        let enemyBullets = [];
        let enemies = [];
        let shields = [];

        // Timers & Animation Cursors
        let lastEnemyTime = 0;
        let lastEnemyShotStep = 0;
        let lastEnemyFireCheck = 0;
        let lastBulletTime = 0;
        let lastMoveTime = 0;
        let lastFireTime = 0;
        let lastBannerTick = 0;
        let attractScrollX = 0;
        let bannerScrollX = 0;
        let bannerText = '';
        let gameOverScrollX = 0;
        let deathFlashStartTime = 0;

        // Input State
        let joystickDir = 0; // -1 left, 0 center, +1 right
        let joystickAnalogValue = 512;
        let fireButtonHeld = false;
        let activeKeys = new Set();
        let soundEnabled = false;
        let flipXAxis = false;

        // DOM Elements
        let neoMatrixEl = null;
        let serialLogEl = null;
        let ledElements = [];

        // --- Web Audio Retro Sound Effects ---
        class RetroAudio {
            constructor() {
                this.ctx = null;
            }
            init() {
                if (!this.ctx) {
                    const AudioContext = window.AudioContext || window.webkitAudioContext;
                    if (AudioContext) this.ctx = new AudioContext();
                }
                if (this.ctx && this.ctx.state === 'suspended') {
                    this.ctx.resume();
                }
            }
            playTone(freqStart, freqEnd, duration, type = 'square', gainVal = 0.08) {
                if (!soundEnabled) return;
                this.init();
                if (!this.ctx) return;

                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freqStart, this.ctx.currentTime);
                if (freqEnd !== freqStart) {
                    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), this.ctx.currentTime + duration);
                }

                gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start();
                osc.stop(this.ctx.currentTime + duration);
            }
            shoot() { this.playTone(880, 260, 0.09, 'square', 0.07); }
            enemyShoot() { this.playTone(420, 150, 0.11, 'sawtooth', 0.05); }
            explosion() { this.playTone(220, 45, 0.18, 'sawtooth', 0.10); }
            shieldHit() { this.playTone(320, 110, 0.12, 'triangle', 0.09); }
            waveClear() {
                this.playTone(523.25, 659.25, 0.12, 'square', 0.08);
                setTimeout(() => this.playTone(659.25, 783.99, 0.12, 'square', 0.08), 110);
                setTimeout(() => this.playTone(783.99, 1046.5, 0.22, 'square', 0.09), 220);
            }
            gameOver() {
                this.playTone(300, 90, 0.45, 'sawtooth', 0.12);
                setTimeout(() => this.playTone(200, 55, 0.55, 'sawtooth', 0.12), 300);
            }
        }
        const audio = new RetroAudio();

        // --- Crisp 3x5 Pixel Font (Left-to-Right Columns) ---
        const FONT_3X5 = {
            'A': [0x1F, 0x05, 0x1F],
            'B': [0x1F, 0x15, 0x0A],
            'C': [0x1F, 0x11, 0x11],
            'D': [0x1F, 0x11, 0x0E],
            'E': [0x1F, 0x15, 0x11],
            'G': [0x0E, 0x11, 0x1D],
            'I': [0x11, 0x1F, 0x11],
            'L': [0x1F, 0x10, 0x10],
            'M': [0x1F, 0x02, 0x1F],
            'N': [0x1F, 0x04, 0x1F],
            'O': [0x1F, 0x11, 0x1F],
            'P': [0x1F, 0x05, 0x07],
            'R': [0x1F, 0x0D, 0x17],
            'S': [0x17, 0x15, 0x1D],
            'T': [0x01, 0x1F, 0x01],
            'U': [0x1F, 0x10, 0x1F],
            'V': [0x0F, 0x10, 0x0F],
            '0': [0x1F, 0x11, 0x1F],
            '1': [0x00, 0x1F, 0x00],
            '2': [0x1D, 0x15, 0x17],
            '3': [0x15, 0x15, 0x1F],
            '4': [0x07, 0x04, 0x1F],
            '5': [0x17, 0x15, 0x1D],
            '6': [0x1F, 0x15, 0x1D],
            '7': [0x01, 0x01, 0x1F],
            '8': [0x1F, 0x15, 0x1F],
            '9': [0x17, 0x15, 0x1F],
            ':': [0x00, 0x0A, 0x00],
            ' ': [0x00, 0x00, 0x00]
        };

        // --- Matrix & Coordinate DOM Initialization ---
        function buildMatrixDOM() {
            neoMatrixEl = document.getElementById('ledMatrix');
            serialLogEl = document.getElementById('serialLog');
            const colLabelsEl = document.getElementById('colLabels');
            const rowLabelsEl = document.getElementById('rowLabels');

            if (!neoMatrixEl) return;
            neoMatrixEl.innerHTML = '';
            colLabelsEl.innerHTML = '';
            rowLabelsEl.innerHTML = '';
            ledElements = [];

            for (let c = 0; c < MATRIX_WIDTH; c++) {
                const span = document.createElement('span');
                span.textContent = c;
                colLabelsEl.appendChild(span);
            }

            for (let r = 0; r < MATRIX_HEIGHT; r++) {
                const span = document.createElement('span');
                span.textContent = r;
                rowLabelsEl.appendChild(span);
            }

            for (let y = 0; y < MATRIX_HEIGHT; y++) {
                ledElements[y] = [];
                for (let x = 0; x < MATRIX_WIDTH; x++) {
                    const pixel = document.createElement('div');
                    pixel.className = 'led-pixel';
                    pixel.title = `(${x}, ${y})`;
                    neoMatrixEl.appendChild(pixel);
                    ledElements[y][x] = pixel;
                }
            }
        }

        function setPixel(x, y, hexColor) {
            if (x < 0 || x >= MATRIX_WIDTH || y < 0 || y >= MATRIX_HEIGHT) return;
            const mappedX = flipXAxis ? (MATRIX_WIDTH - 1 - x) : x;
            const el = ledElements[y]?.[mappedX];
            if (!el) return;
            if (!hexColor) {
                el.style.backgroundColor = '#1b231c';
                el.style.boxShadow = 'inset 0 2px 3px rgba(0, 0, 0, 0.9)';
            } else {
                el.style.backgroundColor = hexColor;
                el.style.boxShadow = `0 0 8px ${hexColor}, inset 0 1px 2px rgba(255, 255, 255, 0.45)`;
            }
        }

        function clearMatrix() {
            for (let y = 0; y < MATRIX_HEIGHT; y++) {
                for (let x = 0; x < MATRIX_WIDTH; x++) {
                    setPixel(x, y, null);
                }
            }
        }

        function fillMatrix(hexColor) {
            for (let y = 0; y < MATRIX_HEIGHT; y++) {
                for (let x = 0; x < MATRIX_WIDTH; x++) {
                    setPixel(x, y, hexColor);
                }
            }
        }

        // Renders 3x5 glyphs left-to-right cleanly across the 16x16 matrix
        function drawTextAt(text, scrollX, startY, color) {
            for (let i = 0; i < text.length; i++) {
                const glyph = FONT_3X5[text[i]] || FONT_3X5[' '];
                const charX = scrollX + (i * 4);
                if (charX > MATRIX_WIDTH || charX + 3 < 0) continue;

                for (let col = 0; col < 3; col++) {
                    const colBits = glyph[col];
                    for (let row = 0; row < 5; row++) {
                        if (colBits & (1 << row)) {
                            setPixel(charX + col, startY + row, color);
                        }
                    }
                }
            }
        }

        function appendSerialLog(tag, msg, colorClass = 'text-emerald-400') {
            if (!serialLogEl) return;
            const line = document.createElement('div');
            line.className = colorClass;
            const label=document.createElement('span');label.className='pa-log-tag';label.textContent='['+tag+'] ';line.append(label,document.createTextNode(msg));
            serialLogEl.appendChild(line);
            serialLogEl.scrollTop = serialLogEl.scrollHeight;
            if (serialLogEl.children.length > 80) {
                serialLogEl.removeChild(serialLogEl.firstChild);
            }
        }

        // --- Core Game Logic ---
        function initShields() {
            shields = [];
            const shieldStartX = [2, 6, 10];
            for (let s = 0; s < shieldStartX.length; s++) {
                for (let w = 0; w < 3; w++) {
                    shields.push({ x: shieldStartX[s] + w, y: 13, active: true });
                }
            }
        }

        function spawnEnemyWave() {
            const spawnPositions = [3, 6, 9, 12];
            enemies = [];
            for (let i = 0; i < MAX_ENEMIES; i++) {
                enemies.push({
                    x: spawnPositions[i],
                    y: 1,
                    active: true,
                    type: (i % 2) + 1
                });
            }
            enemyZigZagDir = Math.random() < 0.5 ? -1 : 1;
            zigZagStepsLeft = Math.floor(Math.random() * 3) + 1;
        }

        function enterAttractScreen() {
            paused=false;updatePauseUI();
            gameState = 'ATTRACT';
            score=0;wave=1;enemyMoveInterval=1100;player={x:7,y:15};bullets=[];enemyBullets=[];enemies=[];shields=[];
            document.getElementById('levelCompleteBanner')?.classList.add('hidden');
            attractScrollX = MATRIX_WIDTH;
            lastBannerTick = performance.now();

            const overlayBanner = document.getElementById('overlayBanner');
            const overlayTitle = document.getElementById('overlayTitle');
            const overlaySubtitle = document.getElementById('overlaySubtitle');
            const startBtn = document.getElementById('startButton');

            if (overlayTitle) {
                overlayTitle.textContent = 'BUTTON TO START';
                overlayTitle.className = 'text-[10px] font-arcade text-cyan-400';
            }
            if (overlaySubtitle) {
                overlaySubtitle.innerHTML = 'Press <span class="text-rose-400 font-semibold">FIRE</span> or <span class="text-cyan-400 font-semibold">SPACE</span>';
            }
            if (startBtn) startBtn.textContent = 'START';
            if (overlayBanner) overlayBanner.classList.remove('hidden');

            updateHUD();
        }

        function startNewGame() {
            if (soundEnabled) audio.init();
            paused=false;updatePauseUI();
            score = 0;
            wave = 1;
            enemyMoveInterval = 1100;
            player = { x: 7, y: 15 };
            bullets = [];
            enemyBullets = [];
            initShields();
            spawnEnemyWave();

            const now = performance.now();
            lastEnemyTime = now;
            lastEnemyShotStep = now;
            lastEnemyFireCheck = now;
            lastBulletTime = now;
            lastMoveTime = now;
            lastFireTime = now;

            gameState = 'PLAYING';
            document.getElementById('overlayBanner')?.classList.add('hidden');
            document.getElementById('levelCompleteBanner')?.classList.add('hidden');
            appendSerialLog('GAME', 'New session started. Wave 01 spawned.', 'text-cyan-400');
            updateHUD();
        }

        function triggerDeathSequence() {
            if (gameState === 'DEATH_FLASH' || gameState === 'GAME_OVER') return;
            gameState = 'DEATH_FLASH';
            deathFlashStartTime = performance.now();
            audio.gameOver();
            appendSerialLog('DEATH', 'Player destroyed! 1.5s Red Screen alert...', 'text-rose-400');
            updateHUD();
        }

        function triggerLevelComplete(completedWave) {
            gameState = 'LEVEL_COMPLETE';
            bannerText = `LVL ${completedWave} COMPLETED  SCORE: ${score}`;
            bannerScrollX = MATRIX_WIDTH;
            lastBannerTick = performance.now();
            audio.waveClear();

            const banner = document.getElementById('levelCompleteBanner');
            const card = document.getElementById('levelCompleteCard');
            const lvlText = document.getElementById('bannerLevelText');
            const scrText = document.getElementById('bannerScoreText');

            if (lvlText) lvlText.textContent = `LVL ${completedWave} COMPLETED!`;
            if (scrText) scrText.textContent = `SCORE: ${String(score).padStart(4, '0')}`;
            if (banner && card) {
                banner.classList.remove('hidden');
                card.classList.remove('animate-level-slide');
                void card.offsetWidth;
                card.classList.add('animate-level-slide');
            }
            appendSerialLog('WAVE', `Wave ${completedWave} cleared! Score: ${score}`, 'text-emerald-400');
        }

        function fireSingleBullet(now) {
            if (now - lastFireTime < 260) return;
            const activeCount = bullets.filter(b => b.active).length;
            if (activeCount >= MAX_BULLETS) return;

            bullets.push({
                x: player.x,
                y: player.y - 1,
                active: true
            });
            lastFireTime = now;
            audio.shoot();
        }

        function updateHUD() {
            const scoreEl = document.getElementById('scoreDisplay');
            const speedEl = document.getElementById('speedDisplay');
            const waveEl = document.getElementById('waveDisplay');

            if (scoreEl) scoreEl.textContent = String(score).padStart(4, '0');
            if(score>bestScore){bestScore=score;try{localStorage.setItem('kl.pixelArcade.best',String(bestScore));}catch(_){}}
            document.getElementById('highScoreDisplay').textContent=String(bestScore).padStart(4,'0');
            if (speedEl) speedEl.textContent = `${enemyMoveInterval}ms`;
            if (waveEl) waveEl.textContent = String(wave).padStart(2, '0');

            // Telemetry Tab updates
            const pinA0Val = document.getElementById('pinA0Val');
            const pinD4Val = document.getElementById('pinD4Val');
            const shipPosVal = document.getElementById('shipPosVal');
            const activeBulletsVal = document.getElementById('activeBulletsVal');
            const shieldHealthVal = document.getElementById('shieldHealthVal');
            const boardStatusVal = document.getElementById('boardStatusVal');

            const dirLabel = joystickAnalogValue < 400 ? 'LEFT' : (joystickAnalogValue > 600 ? 'RIGHT' : 'MID');
            if (pinA0Val) pinA0Val.textContent = `${joystickAnalogValue} (${dirLabel})`;
            if (pinD4Val) pinD4Val.textContent = (fireButtonHeld||activeKeys.has('Space')||activeKeys.has('Enter')) ? 'LOW (PRESSED)' : 'HIGH';
            if (shipPosVal) shipPosVal.textContent = `(${player.x}, ${player.y})`;
            if (activeBulletsVal) activeBulletsVal.textContent = `${bullets.filter(b => b.active).length} / ${MAX_BULLETS}`;

            const intactShields = shields.filter(s => s.active).length;
            if (shieldHealthVal) shieldHealthVal.textContent = `${intactShields} / 9 INTACT`;
            if (boardStatusVal) boardStatusVal.textContent = paused?'PAUSED':gameState.replaceAll('_',' ');
            document.getElementById('paBoardStatus').textContent=paused?'PAUSED':gameState.replaceAll('_',' ');
            updatePauseUI();
        }

        // --- Main Frame Loop ---
        function gameLoop(now) {
            if(paused||!inView||document.hidden){requestAnimationFrame(gameLoop);return;}
            // 1. ATTRACT SCREEN ("BUTTON TO START" scrolling right-to-left)
            if (gameState === 'ATTRACT') {
                const msg = 'BUTTON TO START';
                const msgWidth = msg.length * 4;
                if (now - lastBannerTick > 75) {
                    lastBannerTick = now;
                    attractScrollX--;
                    if (attractScrollX < -msgWidth) {
                        attractScrollX = MATRIX_WIDTH;
                    }
                }
                clearMatrix();
                drawTextAt(msg, attractScrollX, 5, '#00d2ff');
                requestAnimationFrame(gameLoop);
                return;
            }

            // 2. LEVEL COMPLETE MARQUEE ("LVL X COMPLETED SCORE: XXX" scrolling right-to-left)
            if (gameState === 'LEVEL_COMPLETE') {
                const msgWidth = bannerText.length * 4;
                if (now - lastBannerTick > 65) {
                    lastBannerTick = now;
                    bannerScrollX--;
                    if (bannerScrollX < -msgWidth) {
                        document.getElementById('levelCompleteBanner')?.classList.add('hidden');
                        bullets = [];
                        enemyBullets = [];
                        spawnEnemyWave();
                        lastEnemyTime = now;
                        lastEnemyShotStep = now;
                        lastEnemyFireCheck = now;
                        gameState = 'PLAYING';
                        updateHUD();
                        requestAnimationFrame(gameLoop);
                        return;
                    }
                }
                clearMatrix();
                drawTextAt(bannerText, bannerScrollX, 5, '#00ff64');
                requestAnimationFrame(gameLoop);
                return;
            }

            // 3. DEATH FLASH (1.5 seconds solid RED screen)
            if (gameState === 'DEATH_FLASH') {
                fillMatrix('#ff0000');
                if (now - deathFlashStartTime >= 1500) {
                    clearMatrix();
                    gameState = 'GAME_OVER';
                    gameOverScrollX = MATRIX_WIDTH;
                    lastBannerTick = now;

                    const overlayBanner = document.getElementById('overlayBanner');
                    const overlayTitle = document.getElementById('overlayTitle');
                    const overlaySubtitle = document.getElementById('overlaySubtitle');
                    const startBtn = document.getElementById('startButton');

                    if (overlayTitle) {
                        overlayTitle.textContent = 'GAME OVER';
                        overlayTitle.className = 'text-[10px] font-arcade text-rose-400';
                    }
                    if (overlaySubtitle) {
                        overlaySubtitle.innerHTML = `Final Score: <span class="text-yellow-400 font-bold">${score}</span> &bull; Press FIRE`;
                    }
                    if (startBtn) startBtn.textContent = 'PLAY AGAIN';
                    if (overlayBanner) overlayBanner.classList.remove('hidden');
                    appendSerialLog('OVER', 'Board cleared. Displaying GAME OVER marquee.', 'text-rose-400');
                    updateHUD();
                }
                requestAnimationFrame(gameLoop);
                return;
            }

            // 4. GAME OVER MARQUEE ("GAME OVER" scrolling right-to-left)
            if (gameState === 'GAME_OVER') {
                const msg = 'GAME OVER';
                const msgWidth = msg.length * 4;
                if (now - lastBannerTick > 80) {
                    lastBannerTick = now;
                    gameOverScrollX--;
                    if (gameOverScrollX < -msgWidth) {
                        gameOverScrollX = MATRIX_WIDTH;
                    }
                }
                clearMatrix();
                drawTextAt(msg, gameOverScrollX, 5, '#ff0000');
                requestAnimationFrame(gameLoop);
                return;
            }

            // 5. ACTIVE GAMEPLAY ('PLAYING')
            // Player movement (left = 0, right = 15)
            let moveDir = joystickDir;
            if (activeKeys.has('ArrowLeft') || activeKeys.has('KeyA')) moveDir = -1;
            else if (activeKeys.has('ArrowRight') || activeKeys.has('KeyD')) moveDir = 1;

            if (moveDir !== 0 && (now - lastMoveTime > 90)) {
                player.x = Math.max(0, Math.min(MATRIX_WIDTH - 1, player.x + moveDir));
                lastMoveTime = now;
            }

            // Continuous fire if held
            if (fireButtonHeld || activeKeys.has('Space') || activeKeys.has('Enter')) {
                fireSingleBullet(now);
            }

            // Move Player Bullets upward
            if (now - lastBulletTime > 55) {
                lastBulletTime = now;
                for (let i = 0; i < bullets.length; i++) {
                    const b = bullets[i];
                    if (!b.active) continue;
                    b.y--;
                    if (b.y < 0) {
                        b.active = false;
                        continue;
                    }

                    // Check collision with 1x3 Shield pixels
                    for (let s = 0; s < shields.length; s++) {
                        if (shields[s].active && shields[s].x === b.x && shields[s].y === b.y) {
                            shields[s].active = false;
                            b.active = false;
                            audio.shieldHit();
                            break;
                        }
                    }
                    if (!b.active) continue;

                    // Check collision with Enemies
                    for (let j = 0; j < enemies.length; j++) {
                        if (enemies[j].active && enemies[j].x === b.x && enemies[j].y === b.y) {
                            enemies[j].active = false;
                            b.active = false;
                            score += 10;
                            audio.explosion();
                            appendSerialLog('HIT', `Enemy destroyed at (${enemies[j].x}, ${enemies[j].y})! +10 PTS`, 'text-yellow-400');
                            break;
                        }
                    }
                }
                bullets = bullets.filter(b => b.active);
            }

            // Random Enemy Firing
            if (now - lastEnemyFireCheck > 650) {
                lastEnemyFireCheck = now;
                if (Math.random() < 0.35 && enemyBullets.filter(b => b.active).length < MAX_ENEMY_BULLETS) {
                    const candidates = enemies.filter(e => e.active && e.y < 14);
                    if (candidates.length > 0) {
                        const shooter = candidates[Math.floor(Math.random() * candidates.length)];
                        enemyBullets.push({
                            x: shooter.x,
                            y: shooter.y + 1,
                            active: true
                        });
                        audio.enemyShoot();
                    }
                }
            }

            // Move Enemy Shots downward
            if (now - lastEnemyShotStep > 220) {
                lastEnemyShotStep = now;
                for (let b = 0; b < enemyBullets.length; b++) {
                    const eb = enemyBullets[b];
                    if (!eb.active) continue;
                    eb.y++;
                    if (eb.y >= MATRIX_HEIGHT) {
                        eb.active = false;
                        continue;
                    }

                    // Destroy shield pixel if hit
                    for (let s = 0; s < shields.length; s++) {
                        if (shields[s].active && shields[s].x === eb.x && shields[s].y === eb.y) {
                            shields[s].active = false;
                            eb.active = false;
                            audio.shieldHit();
                            appendSerialLog('BARRIER', `Enemy shot destroyed shield at (${shields[s].x}, 13)`, 'text-amber-400');
                            break;
                        }
                    }
                    if (!eb.active) continue;

                    // Check player ship hit
                    if (eb.x === player.x && eb.y === player.y) {
                        eb.active = false;
                        triggerDeathSequence();
                        requestAnimationFrame(gameLoop);
                        return;
                    }
                }
                enemyBullets = enemyBullets.filter(eb => eb.active);
            }

            // Less Predictable Zig-Zag Enemy Descent & Shield Overlap Destruction
            if (now - lastEnemyTime > enemyMoveInterval) {
                lastEnemyTime = now;

                if (zigZagStepsLeft <= 0) {
                    const roll = Math.floor(Math.random() * 5);
                    if (roll < 2) enemyZigZagDir = -1;
                    else if (roll < 4) enemyZigZagDir = 1;
                    else enemyZigZagDir = 0;
                    zigZagStepsLeft = Math.floor(Math.random() * 3) + 1;
                }

                let shiftX = enemyZigZagDir;
                for (let i = 0; i < enemies.length; i++) {
                    if (enemies[i].active) {
                        if (enemies[i].x + shiftX < 0 || enemies[i].x + shiftX >= MATRIX_WIDTH) {
                            enemyZigZagDir = -enemyZigZagDir;
                            shiftX = enemyZigZagDir;
                            break;
                        }
                    }
                }
                zigZagStepsLeft--;

                let anyEnemyLeft = false;
                for (let i = 0; i < enemies.length; i++) {
                    const e = enemies[i];
                    if (!e.active) continue;
                    anyEnemyLeft = true;
                    e.x = Math.max(0, Math.min(MATRIX_WIDTH - 1, e.x + shiftX));
                    e.y++;

                    // Destroy any shield pixel overlapped by descending enemies
                    for (let s = 0; s < shields.length; s++) {
                        if (shields[s].active && shields[s].x === e.x && shields[s].y === e.y) {
                            shields[s].active = false;
                            audio.shieldHit();
                            appendSerialLog('CRUSH', `Enemy crushed shield at (${shields[s].x}, 13)`, 'text-amber-400');
                        }
                    }

                    if (e.y >= player.y) {
                        triggerDeathSequence();
                        requestAnimationFrame(gameLoop);
                        return;
                    }
                }

                if (!anyEnemyLeft) {
                    const finishedWave = wave;
                    wave++;
                    if (enemyMoveInterval > 550) enemyMoveInterval -= 100;
                    triggerLevelComplete(finishedWave);
                    requestAnimationFrame(gameLoop);
                    return;
                }
            }

            // Render Frame to 16x16 Matrix
            clearMatrix();

            // 1. Shields (Blue)
            for (let s = 0; s < shields.length; s++) {
                if (shields[s].active) {
                    setPixel(shields[s].x, shields[s].y, '#0096ff');
                }
            }

            // 2. Player Ship (Cyan-Green)
            setPixel(player.x, player.y, '#00ff64');

            // 3. Player Bullets (Yellow)
            for (let i = 0; i < bullets.length; i++) {
                if (bullets[i].active) {
                    setPixel(bullets[i].x, bullets[i].y, '#ffff00');
                }
            }

            // 4. Enemy Shots (Orange)
            for (let b = 0; b < enemyBullets.length; b++) {
                if (enemyBullets[b].active) {
                    setPixel(enemyBullets[b].x, enemyBullets[b].y, '#ff6a00');
                }
            }

            // 5. Enemies (Red / Magenta)
            for (let i = 0; i < enemies.length; i++) {
                if (enemies[i].active) {
                    const col = enemies[i].type === 1 ? '#ff0000' : '#ff00ff';
                    setPixel(enemies[i].x, enemies[i].y, col);
                }
            }

            updateHUD();
            requestAnimationFrame(gameLoop);
        }

        
        // Portfolio integration: isolated controls, accessibility, and local high score.
        const root=document.getElementById('pixel-arcade-exhibit');
        if(!root)return;
        const $=id=>document.getElementById(id);
        const arena=$('paArena');
        let paused=false,pauseStart=0,inView=true,bestScore=0;
        try{bestScore=Math.max(0,Number(localStorage.getItem('kl.pixelArcade.best'))||0);}catch(_){}
        const playable=()=>['PLAYING','LEVEL_COMPLETE','DEATH_FLASH'].includes(gameState);
        const focusArena=()=>{try{arena.focus({preventScroll:true});}catch(_){arena.focus();}};
        function updatePauseUI(){
            const b=$('paPause');if(!b)return;
            b.disabled=!playable();b.textContent=paused?'Resume':'Pause';
            b.setAttribute('aria-pressed',String(paused));
            $('paPauseOverlay').hidden=!paused;
        }
        function setPaused(next){
            if(next===paused||next&&!playable())return;
            const now=performance.now();
            if(next){
                pauseStart=now;paused=true;clearInputs();
            }else{
                const shift=now-pauseStart;
                lastEnemyTime+=shift;lastEnemyShotStep+=shift;lastEnemyFireCheck+=shift;
                lastBulletTime+=shift;lastMoveTime+=shift;lastFireTime+=shift;lastBannerTick+=shift;
                deathFlashStartTime+=shift;paused=false;focusArena();
            }
            updateHUD();
        }
        function clearInputs(){
            activeKeys.clear();fireButtonHeld=false;joystickDir=0;joystickAnalogValue=512;
            $('fireBtn').classList.remove('pressed');
            $('joystickKnob').style.transform='translateX(0px)';
            $('joystickAnalogBadge').textContent='A0: 512 (CENTER)';
        }
        function startOrFire(){
            if(paused){setPaused(false);return;}
            if(gameState==='ATTRACT'||gameState==='GAME_OVER'){startNewGame();}
            else if(gameState==='PLAYING'){fireSingleBullet(performance.now());}
            updateHUD();
        }
        function setTab(code){
            $('tabCodeBtn').setAttribute('aria-selected',String(code));
            $('tabMonitorBtn').setAttribute('aria-selected',String(!code));
            $('codeTabPanel').classList.toggle('hidden',!code);
            $('monitorTabPanel').classList.toggle('hidden',code);
            $('copyCodeBtn').hidden=!code;$('paDownloadFirmware').hidden=!code;
        }
        async function copyFirmware(){
            const b=$('copyCodeBtn');let ok=false;
            try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(ARDUINO_CPP_CODE);ok=true;}}catch(_){}
            if(!ok){
                const t=document.createElement('textarea');t.value=ARDUINO_CPP_CODE;
                t.style.position='fixed';t.style.opacity='0';root.append(t);t.select();
                try{ok=document.execCommand('copy');}catch(_){}t.remove();
            }
            b.textContent=ok?'Copied':'Select and copy';
            setTimeout(()=>{b.textContent='Copy code';},1800);
        }
        function init(){
            $('arduinoCodeSource').textContent=ARDUINO_CPP_CODE;
            buildMatrixDOM();
            appendSerialLog('BOOT','Arduino Mega 2560 simulator initialized.','text-emerald-400');
            appendSerialLog('MATRIX','16×16 NeoPixel grid ready · 256 virtual LEDs.','text-cyan-400');
            appendSerialLog('INPUT','Joystick A0 · fire button D4 · simulated data output D6.','text-amber-400');
            $('startButton').addEventListener('click',()=>{clearInputs();startNewGame();focusArena();});
            $('resetBtn').addEventListener('click',()=>{clearInputs();enterAttractScreen();appendSerialLog('RESET','Returned to attract mode.','text-cyan-400');focusArena();});
            $('paPause').addEventListener('click',()=>setPaused(!paused));
            $('paResume').addEventListener('click',()=>setPaused(false));
            $('soundToggle').addEventListener('click',()=>{
                soundEnabled=!soundEnabled;$('soundToggle').setAttribute('aria-pressed',String(soundEnabled));
                $('soundText').textContent=soundEnabled?'Sound on':'Sound off';
                if(soundEnabled){try{audio.init();}catch(_){}}
                else if(audio.ctx&&audio.ctx.state==='running'){audio.ctx.suspend().catch(()=>{});}
            });
            $('mirrorToggle').addEventListener('click',()=>{
                flipXAxis=!flipXAxis;$('mirrorToggle').setAttribute('aria-pressed',String(flipXAxis));
                $('mirrorText').textContent=flipXAxis?'X-map: flipped':'X-map: standard';
                appendSerialLog('MATRIX','X-axis mapping: '+(flipXAxis?'FLIPPED':'STANDARD')+'.','text-amber-400');
            });
            const fullscreen=$('paFullscreen');
            if(!root.requestFullscreen)fullscreen.hidden=true;
            fullscreen.addEventListener('click',async()=>{
                try{if(document.fullscreenElement===root)await document.exitFullscreen();else await root.requestFullscreen();}
                catch(_){appendSerialLog('VIEW','Fullscreen unavailable in this browser.','text-amber-400');}
                focusArena();
            });
            document.addEventListener('fullscreenchange',()=>{fullscreen.textContent=document.fullscreenElement===root?'Exit fullscreen':'Fullscreen';});
            $('tabCodeBtn').addEventListener('click',()=>setTab(true));
            $('tabMonitorBtn').addEventListener('click',()=>setTab(false));
            $('copyCodeBtn').addEventListener('click',copyFirmware);
            $('paDownloadFirmware').addEventListener('click',()=>{
                const url=URL.createObjectURL(new Blob([ARDUINO_CPP_CODE],{type:'text/plain;charset=utf-8'}));
                const a=document.createElement('a');a.href=url;a.download='galaga_16x16_v5.ino';root.append(a);a.click();a.remove();
                setTimeout(()=>URL.revokeObjectURL(url),1000);
            });
            $('clearSerialBtn').addEventListener('click',()=>{if(serialLogEl)serialLogEl.innerHTML='';});
            setTab(false);
            let joystickPointer=null,firePointer=null;
            const base=$('joystickBase'),fire=$('fireBtn'),knob=$('joystickKnob'),badge=$('joystickAnalogBadge');
            function joystick(clientX){
                const r=base.getBoundingClientRect(),max=r.width*.28;
                const dx=Math.max(-max,Math.min(max,clientX-r.left-r.width/2));
                joystickAnalogValue=Math.round(512+511*dx/Math.max(max,1));
                joystickDir=joystickAnalogValue<400?-1:joystickAnalogValue>600?1:0;
                knob.style.transform='translateX('+dx+'px)';
                badge.textContent='A0: '+joystickAnalogValue+' ('+(joystickDir<0?'LEFT':joystickDir>0?'RIGHT':'CENTER')+')';
                updateHUD();
            }
            function stopStick(){
                joystickPointer=null;joystickDir=0;joystickAnalogValue=512;
                knob.style.transform='translateX(0px)';badge.textContent='A0: 512 (CENTER)';updateHUD();
            }
            base.addEventListener('pointerdown',e=>{
                if(joystickPointer!==null)return;e.preventDefault();focusArena();joystickPointer=e.pointerId;
                try{base.setPointerCapture(e.pointerId);}catch(_){}joystick(e.clientX);
            });
            base.addEventListener('pointermove',e=>{if(e.pointerId===joystickPointer){e.preventDefault();joystick(e.clientX);}});
            for(const type of ['pointerup','pointercancel','lostpointercapture'])base.addEventListener(type,e=>{if(e.pointerId===joystickPointer)stopStick();});
            fire.addEventListener('pointerdown',e=>{
                if(firePointer!==null)return;e.preventDefault();focusArena();firePointer=e.pointerId;
                try{fire.setPointerCapture(e.pointerId);}catch(_){}fireButtonHeld=true;fire.classList.add('pressed');startOrFire();
            });
            for(const type of ['pointerup','pointercancel','lostpointercapture'])fire.addEventListener(type,e=>{
                if(e.pointerId===firePointer){firePointer=null;fireButtonHeld=false;fire.classList.remove('pressed');updateHUD();}
            });
            fire.addEventListener('click',e=>{if(e.detail===0){focusArena();startOrFire();}});
            arena.addEventListener('pointerdown',e=>{if(!e.target.closest('button')&&!e.target.closest('#joystickBase'))focusArena();});
            const validKeys=new Set(['ArrowLeft','ArrowRight','KeyA','KeyD','Space','Enter','KeyR','KeyP']);
            function keyboardDir(){
                const left=activeKeys.has('ArrowLeft')||activeKeys.has('KeyA'),right=activeKeys.has('ArrowRight')||activeKeys.has('KeyD');
                const dir=left?-1:right?1:0;
                if(joystickPointer!==null&&!dir)return;
                joystickAnalogValue=dir<0?120:dir>0?900:512;
                knob.style.transform='translateX('+(dir*22)+'px)';
                badge.textContent='A0: '+joystickAnalogValue+' ('+(dir<0?'LEFT':dir>0?'RIGHT':'CENTER')+')';
            }
            window.addEventListener('keydown',e=>{
                if(!validKeys.has(e.code)||e.altKey||e.ctrlKey||e.metaKey||!arena.contains(document.activeElement))return;
                if(document.activeElement!==arena&&['Space','Enter'].includes(e.code)&&document.activeElement.tagName==='BUTTON')return;
                e.preventDefault();
                if(e.code==='KeyP'){if(!e.repeat)setPaused(!paused);return;}
                if(e.code==='KeyR'){if(!e.repeat){clearInputs();enterAttractScreen();}return;}
                if(paused&&e.code!=='Space'&&e.code!=='Enter')return;
                activeKeys.add(e.code);
                if(e.code==='Space'||e.code==='Enter'){fire.classList.add('pressed');if(!e.repeat)startOrFire();}
                else keyboardDir();
                updateHUD();
            });
            window.addEventListener('keyup',e=>{
                if(!activeKeys.has(e.code))return;activeKeys.delete(e.code);
                if(e.code==='Space'||e.code==='Enter'){if(!fireButtonHeld&&!activeKeys.has('Space')&&!activeKeys.has('Enter'))fire.classList.remove('pressed');}
                else keyboardDir();updateHUD();
            });
            function releaseAll(){joystickPointer=null;firePointer=null;clearInputs();updateHUD();}
            window.addEventListener('blur',()=>{releaseAll();if(playable())setPaused(true);});
            arena.addEventListener('focusout',e=>{if(!arena.contains(e.relatedTarget))releaseAll();});
            document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseAll();if(playable())setPaused(true);}});
            if('IntersectionObserver' in window){
                new IntersectionObserver(entries=>{
                    inView=entries.some(entry=>entry.isIntersecting);
                    if(!inView&&playable()){releaseAll();setPaused(true);}
                },{threshold:0}).observe(root);
            }
            enterAttractScreen();
            requestAnimationFrame(gameLoop);
        }
        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();

})();
