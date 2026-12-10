 
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Sword Battle 3D</title>
<link rel="stylesheet" href="style.css">
</head>
<body>

<div id="authScreen" class="screen">
  <div class="panel">
    <h1>⚔️ SWORD BATTLE 3D</h1>
    <h2 id="authTitle">MASUK / DAFTAR</h2>
    <input id="username" placeholder="Masukkan username" maxlength="18" autocomplete="username">
    <div id="genderBox">
      <select id="gender">
        <option value="male">Laki-laki</option>
        <option value="female">Perempuan</option>
      </select>
    </div>
    <button id="authButton">MASUK</button>
    <button id="switchAuth" class="secondary">Belum punya akun? Daftar</button>
    <p id="authMessage"></p>
  </div>
</div>

<div id="menuScreen" class="screen hidden">
  <div class="panel">
    <h1>⚔️ SWORD BATTLE 3D</h1>
    <h2 id="welcome">Pemain</h2>
    <div class="stats">
      <div>LEVEL <b id="levelText">1</b></div>
      <div>EXP <b id="expText">0 / 50</b></div>
      <div>KOIN <b id="coinText">0</b></div>
      <div>MENANG <b id="winText">0</b></div>
    </div>
    <div class="xpOuter"><div id="xpFill"></div></div>
    <button id="playButton">⚔️ MAIN LAWAN AI</button>
    <button id="multiButton">🌐 MULTIPLAYER</button>
    <button id="shopButton">🛒 SHOP</button>
    <button id="logoutButton" class="secondary">LOGOUT</button>
  </div>
</div>

<div id="shopScreen" class="screen hidden">
  <div class="panel shopPanel">
    <h1>🛒 SHOP</h1>
    <div class="shopCoins">KOIN: <b id="shopCoins">0</b></div>
    <div id="shopItems"></div>
    <button id="closeShop" class="secondary">KEMBALI</button>
  </div>
</div>

<div id="multiScreen" class="screen hidden">
  <div class="panel">
    <h2>MULTIPLAYER</h2>
    <button id="createRoom">BUAT ROOM</button>
    <input id="roomCode" placeholder="Kode room">
    <button id="joinRoom">GABUNG ROOM</button>
    <p id="roomMessage"></p>
    <button id="leaveRoom" class="secondary">KELUAR ROOM</button>
    <button id="backMulti" class="secondary">KEMBALI</button>
  </div>
</div>

<div id="gameScreen" class="hidden">
  <div id="gameCanvas"></div>

  <div id="hud">
    <div class="hudBox">
      <b id="playerName">PLAYER</b>
      <div class="bar"><div id="playerHP"></div></div>
      <span id="playerHPText">100 / 100</span>
    </div>
    <div class="hudBox">
      <b id="enemyName">ENEMY</b>
      <div class="bar"><div id="enemyHP"></div></div>
      <span id="enemyHPText">100 / 100</span>
    </div>
  </div>

  <div id="levelHUD">LEVEL 1</div>
  <div id="message"></div>

  <div id="controls">
    <div id="joystick"><div id="stick"></div></div>
    <div id="actionButtons">
      <button id="attackButton">⚔️<small>SERANG</small></button>
      <button id="shootButton" class="hidden">🏹<small>TEMBAK</small></button>
      <button id="jumpButton">⬆️<small>LOMPAT</small></button>
    </div>
  </div>

  <div id="result" class="hidden">
    <div class="panel">
      <h1 id="resultTitle">MENANG!</h1>
      <p id="resultText"></p>
      <button id="againButton">MAIN LAGI</button>
      <button id="menuButton" class="secondary">MENU</button>
    </div>
  </div>
</div>

<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="game.js"></script>
<script src="multiplayer.js"></script>
</body>
</html>
