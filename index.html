 
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>Sword Battle 3D</title>

<style>
* { box-sizing:border-box; }

body {
  margin:0;
  overflow:hidden;
  background:#172b42;
  font-family:Arial,sans-serif;
  color:white;
}

#gameWorld {
  position:fixed;
  inset:0;
  display:none;
}

canvas {
  display:block;
  width:100%;
  height:100%;
}

.screen {
  position:fixed;
  inset:0;
  z-index:30;
  display:none;
  align-items:center;
  justify-content:center;
  padding:20px;
  background:linear-gradient(135deg,#10243d,#284e70);
  overflow-y:auto;
}

.screen.active { display:flex; }

.panel {
  width:100%;
  max-width:390px;
  padding:24px;
  border-radius:18px;
  background:#132b46;
  border:2px solid #4c85b4;
  box-shadow:0 10px 35px #0008;
  text-align:center;
}

h1 { margin:5px 0 18px; color:#ffd84d; }
h2 { color:#ffd84d; }

input, select {
  display:block;
  width:100%;
  padding:14px;
  margin:10px 0;
  border:0;
  border-radius:9px;
  font-size:16px;
}

button {
  padding:13px 17px;
  margin:5px;
  border:0;
  border-radius:10px;
  background:#e94b3c;
  color:white;
  font-weight:bold;
  font-size:15px;
}

button:disabled {
  background:#555;
  opacity:.6;
}

.green { background:#159d58; }
.blue { background:#287bc0; }
.gold { background:#c58a12; }

.small {
  font-size:13px;
  color:#c8d8e8;
  line-height:1.5;
}

#menuTop {
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:8px;
  margin-bottom:20px;
}

.coin {
  color:#ffd84d;
  font-weight:bold;
  font-size:19px;
}

.shopItem {
  background:#203e5d;
  border-radius:12px;
  padding:12px;
  margin:10px 0;
  text-align:left;
}

.shopItem button { float:right; }

#hud {
  position:absolute;
  top:12px;
  left:12px;
  z-index:5;
  color:white;
  font-weight:bold;
  text-shadow:1px 1px 3px black;
}

#message { margin-top:8px; }

#buttons {
  position:absolute;
  bottom:25px;
  right:20px;
  z-index:5;
  display:flex;
  gap:8px;
}

#stick {
  position:absolute;
  bottom:25px;
  left:20px;
  width:110px;
  height:110px;
  border-radius:50%;
  background:#ffffff55;
  border:2px solid white;
  z-index:5;
  touch-action:none;
}

#knob {
  width:45px;
  height:45px;
  margin:30px;
  border-radius:50%;
  background:#3498db;
  pointer-events:none;
}

#enemyPanel {
  position:absolute;
  top:75px;
  left:12px;
  z-index:5;
  font-weight:bold;
  text-shadow:1px 1px 3px black;
  width:160px;
}

.hpBar {
  width:150px;
  height:13px;
  background:#333;
  border:2px solid white;
  border-radius:10px;
  overflow:hidden;
  margin-top:4px;
}

.hpFill {
  width:100%;
  height:100%;
  background:#20dd45;
}

#playerBar {
  position:absolute;
  top:100px;
  left:12px;
  z-index:5;
  width:150px;
  height:13px;
  background:#333;
  border:2px solid white;
  border-radius:10px;
  overflow:hidden;
}

#playerFill {
  width:100%;
  height:100%;
  background:#20dd45;
}

#gameOverlay {
  display:none;
  position:absolute;
  inset:0;
  z-index:20;
  background:#000b;
  color:white;
  align-items:center;
  justify-content:center;
  flex-direction:column;
  text-align:center;
}

/* MULTIPLAYER */

#roomInfo {
  margin:12px 0;
  overflow-wrap:anywhere;
}

#startOnlineButton,
#leaveRoomButton {
  display:none;
}

@media (max-width:500px) {
  .panel { padding:18px; }
  #buttons { right:10px; bottom:15px; }
  #stick { left:10px; bottom:15px; }
}
</style>
</head>

<body>

<div id="gameWorld"></div>

<!-- LOGIN / DAFTAR -->
<div id="authScreen" class="screen active">
  <div class="panel">
    <h1>⚔️ SWORD BATTLE 3D</h1>
    <h2 id="authTitle">MASUK GAME</h2>

    <input id="usernameInput" maxlength="16" placeholder="Username">
    <input id="passwordInput" type="password" maxlength="32" placeholder="Password">

    <div id="genderArea" style="display:none">
      <p>Pilih jenis kelamin</p>
      <select id="genderInput">
        <option value="Laki-laki">Laki-laki</option>
        <option value="Perempuan">Perempuan</option>
      </select>
    </div>

    <button id="authButton" class="green" style="width:100%">MASUK</button>
    <button id="switchAuth" class="blue" style="width:100%">BUAT AKUN BARU</button>

    <p id="authMessage" class="small">Masuk dengan akun yang sudah dibuat.</p>
    <p class="small">Akun tersimpan di browser HP ini. Jangan gunakan password penting.</p>
  </div>
</div>

<!-- MENU UTAMA -->
<div id="menuScreen" class="screen">
  <div class="panel">

    <div id="menuTop">
      <span id="profileName">Pemain</span>
      <span class="coin">🪙 <span id="coinText">0</span></span>
    </div>

    <h1>⚔️ SWORD BATTLE</h1>
    <p id="welcomeText">Selamat datang!</p>

    <button id="playButton" class="green" style="width:100%;font-size:19px">
      ▶ MULAI BERTARUNG
    </button>

    <button id="multiplayerButton" class="blue" style="width:100%">
      🌐 MULTIPLAYER
    </button>

    <button id="shopButton" class="gold" style="width:100%">
      🛒 SHOP
    </button>

    <button id="logoutButton" class="blue" style="width:100%">
      KELUAR AKUN
    </button>

    <p class="small">Menang melawan musuh akan mendapat 50 koin.</p>
  </div>
</div>

<!-- SHOP -->
<div id="shopScreen" class="screen">
  <div class="panel">
    <h1>🛒 SHOP</h1>
    <p class="coin">Koin: 🪙 <span id="shopCoinText">0</span></p>
    <div id="shopItems"></div>
    <button id="backShop" class="blue" style="width:100%">KEMBALI</button>
  </div>
</div>

<!-- MULTIPLAYER -->
<div id="multiplayerScreen" class="screen">
  <div class="panel">

    <h1>🌐 MULTIPLAYER</h1>
    <p>Bertarung bersama teman secara online.</p>

    <button id="createRoomButton" class="green" style="width:100%">
      BUAT ROOM
    </button>

    <input id="joinRoomInput" maxlength="6" placeholder="Kode room">

    <button id="joinRoomButton" class="blue" style="width:100%">
      GABUNG ROOM
    </button>

    <div id="roomInfo" class="small">Belum masuk room.</div>

    <button id="startOnlineButton" class="green" style="width:100%" disabled>
      MULAI BERTARUNG
    </button>

    <button id="leaveRoomButton" style="width:100%">
      KELUAR ROOM
    </button>

    <button id="closeMultiplayerButton" class="blue" style="width:100%">
      KEMBALI
    </button>

  </div>
</div>

<!-- HUD GAME -->
<div id="hud">
  <div>SWORD BATTLE 3D</div>
  <div>HP: <span id="hpText">100</span></div>
  <div id="message">Ayo bertarung!</div>
</div>

<div id="enemyPanel">
  MUSUH: <span id="enemyHPText">100</span>
  <div class="hpBar">
    <div class="hpFill" id="enemyFill"></div>
  </div>
</div>

<div id="playerBar">
  <div id="playerFill"></div>
</div>

<div id="stick">
  <div id="knob"></div>
</div>

<div id="buttons">
  <button id="jump">LOMPAT</button>
  <button id="attack">SERANG</button>
</div>

<div id="gameOverlay">
  <h1 id="resultTitle">KAMU MENANG!</h1>
  <p id="resultText"></p>
  <button id="restartGame" class="green">MAIN LAGI</button>
  <button id="backMenu" class="blue">MENU UTAMA</button>
</div>

<!-- LIBRARY DAN GAME SCRIPT -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="game.js"></script>
<script src="multiplayer.js"></script>

<!-- LANDSCAPE -->
<script>
async function setLandscape() {
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock("landscape");
    }
  } catch (e) {
    console.log("Browser tidak mendukung kunci landscape");
  }
}

document.addEventListener("click", setLandscape, { once: true });
</script>

</body>
</html>
