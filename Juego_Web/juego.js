/**
 * ==============================================================
 * 🎮 MALVINAS ARCADE — PARTE DE JUEGO E INTERFAZ (juego.js)
 * ==============================================================
 * Este archivo maneja la interacción con el jugador:
 * - Bucle principal (gameLoop) y estados del juego
 * - Transición limpia de pantallas (Inicio, Carga Retro, Juego)
 * - Pantalla de carga con Analía haciendo sus poses en el escenario
 * - Controles de teclado PC y botones táctiles de celular
 * - Modales de Salón de la Fama, Opciones y Registro de Cupones
 * - Detección de celular horizontal y aviso de rotación
 * ==============================================================
 */

/**************************************************************
     * 6. CONTROLES (TECLADO PC + BOTONES TÁCTILES + JOYSTICK / GAMEPAD)
     **************************************************************/
    const keyboardState = { left: false, right: false, jump: false, shoot: false };
    const touchState = { left: false, right: false, jump: false, shoot: false };
    const gamepadState = { left: false, right: false, jump: false, shoot: false };

    function syncCombinedKeys() {
      if (typeof keys === 'undefined') return;
      keys.left = keyboardState.left || touchState.left || gamepadState.left;
      keys.right = keyboardState.right || touchState.right || gamepadState.right;
      keys.jump = keyboardState.jump || touchState.jump || gamepadState.jump;
      keys.shoot = keyboardState.shoot || touchState.shoot || gamepadState.shoot;
    }

    function resetAllInputs() {
      keyboardState.left = keyboardState.right = keyboardState.jump = keyboardState.shoot = false;
      touchState.left = touchState.right = touchState.jump = touchState.shoot = false;
      gamepadState.left = gamepadState.right = gamepadState.jump = gamepadState.shoot = false;
      syncCombinedKeys();
    }

    window.addEventListener('blur', resetAllInputs);

    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      if (document.querySelector('.modal-overlay.active')) return;
      if (typeof gameState !== 'undefined' && gameState !== 'PLAYING') return;

      if (['ArrowLeft', 'KeyA'].includes(e.code)) keyboardState.left = true;
      if (['ArrowRight', 'KeyD'].includes(e.code)) keyboardState.right = true;
      if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) {
        keyboardState.jump = true;
        if (e.code === 'Space') e.preventDefault();
      }
      if (['KeyX', 'KeyZ', 'KeyC', 'KeyF', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(e.code)) {
        if (!e.repeat) {
          keyboardState.shoot = true;
          syncCombinedKeys();
          shootIceBall();
          return;
        }
      }
      syncCombinedKeys();
    });

    window.addEventListener('keyup', (e) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) keyboardState.left = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) keyboardState.right = false;
      if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) keyboardState.jump = false;
      if (['KeyX', 'KeyZ', 'KeyC', 'KeyF', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(e.code)) keyboardState.shoot = false;
      syncCombinedKeys();
    });

    function bindTouchButton(btnId, keyName) {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      const start = (e) => {
        e.preventDefault();
        touchState[keyName] = true;
        syncCombinedKeys();
        btn.classList.add('active');
        if (keyName === 'shoot') shootIceBall();
      };
      const end = (e) => {
        e.preventDefault();
        touchState[keyName] = false;
        syncCombinedKeys();
        btn.classList.remove('active');
      };
      btn.addEventListener('mousedown', start);
      btn.addEventListener('mouseup', end);
      btn.addEventListener('mouseleave', end);
      btn.addEventListener('touchstart', start, { passive: false });
      btn.addEventListener('touchend', end, { passive: false });
      btn.addEventListener('touchcancel', end, { passive: false });
    }

    // D-Pad táctil con deslizamiento fluido del pulgar entre ◀ y ▶ (multitouch real para celular)
    (function bindSlidingDpad() {
      const dpad = document.querySelector('.dpad');
      const btnLeft = document.getElementById('btnLeft');
      const btnRight = document.getElementById('btnRight');
      if (!dpad || !btnLeft || !btnRight) {
        bindTouchButton('btnLeft', 'left');
        bindTouchButton('btnRight', 'right');
        return;
      }

      const setDpadState = (leftActive, rightActive) => {
        touchState.left = leftActive;
        touchState.right = rightActive;
        syncCombinedKeys();
        btnLeft.classList.toggle('active', leftActive);
        btnRight.classList.toggle('active', rightActive);
      };

      const updateDpadFromTouches = (e) => {
        e.preventDefault();
        const leftRect = btnLeft.getBoundingClientRect();
        const rightRect = btnRight.getBoundingClientRect();
        const pad = 16; // Margen generoso alrededor del pulgar al deslizar
        let leftActive = false;
        let rightActive = false;

        for (let i = 0; i < e.touches.length; i++) {
          const t = e.touches[i];
          const x = t.clientX;
          const y = t.clientY;
          if (y >= Math.min(leftRect.top, rightRect.top) - pad && y <= Math.max(leftRect.bottom, rightRect.bottom) + pad) {
            if (x >= leftRect.left - pad && x <= leftRect.right + 6) {
              leftActive = true;
            } else if (x >= rightRect.left - 6 && x <= rightRect.right + pad) {
              rightActive = true;
            }
          }
        }
        setDpadState(leftActive, rightActive);
      };

      dpad.addEventListener('touchstart', updateDpadFromTouches, { passive: false });
      dpad.addEventListener('touchmove', updateDpadFromTouches, { passive: false });
      dpad.addEventListener('touchend', updateDpadFromTouches, { passive: false });
      dpad.addEventListener('touchcancel', () => setDpadState(false, false), { passive: false });

      // Soporte de mouse para pruebas en PC
      btnLeft.addEventListener('mousedown', (e) => { e.preventDefault(); setDpadState(true, false); });
      btnRight.addEventListener('mousedown', (e) => { e.preventDefault(); setDpadState(false, true); });
      ['mouseup', 'mouseleave'].forEach(ev => {
        btnLeft.addEventListener(ev, () => { if (touchState.left) setDpadState(false, touchState.right); });
        btnRight.addEventListener(ev, () => { if (touchState.right) setDpadState(touchState.left, false); });
      });
    })();

    bindTouchButton('btnJump', 'jump');
    bindTouchButton('btnShoot', 'shoot');

    /**************************************************************
     * 7. MODALES: REGISTRO DE PUNTAJE, CUPÓN Y PANEL ADMIN
     **************************************************************/
    const registerModal = document.getElementById('registerModal');
    const replayConfirmModal = document.getElementById('replayConfirmModal');
    const adminModal = document.getElementById('adminModal');
    let registerModalLockUntil = 0;
    let replayConfirmLockUntil = 0;
    let pauseModalLockUntil = 0;
    const REGISTER_MODAL_LOCK_MS = 900;
    const REPLAY_CONFIRM_LOCK_MS = 350;
    const PAUSE_MODAL_LOCK_MS = 350;

    function goToTitleScreen() {
      if (replayConfirmModal) replayConfirmModal.classList.remove('active');
      if (registerModal) registerModal.classList.remove('active');
      if (pauseModal) pauseModal.classList.remove('active');
      if (rankingModal) rankingModal.classList.remove('active');
      registerModalLockUntil = 0;
      replayConfirmLockUntil = 0;
      pauseModalLockUntil = 0;
      resetAllInputs();
      if (typeof gameState !== 'undefined') gameState = 'TITLE';
      showArcadeScreen('title');
    }

    function openReplayConfirmModal() {
      if (!replayConfirmModal) {
        restartFullGame();
        return;
      }
      const warnText = document.getElementById('replayWarnText');
      if (warnText) {
        if (typeof score === 'number' && score > 0) {
          warnText.innerHTML = `Si jugás de nuevo ahora, vas a perder los <strong style="color:#facc15;">${score} pts</strong> de esta partida y <strong>no se van a cargar</strong> en el ranking semanal.`;
        } else {
          warnText.innerHTML = 'Si jugás de nuevo ahora, <strong>no vas a cargar tus puntos</strong> de esta partida en el ranking semanal.';
        }
      }
      replayConfirmLockUntil = performance.now() + REPLAY_CONFIRM_LOCK_MS;
      replayConfirmModal.classList.add('active');
      if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
      const btnCancel = document.getElementById('btnCancelReplay');
      setTimeout(() => {
        if (replayConfirmModal && replayConfirmModal.classList.contains('active') && btnCancel) {
          btnCancel.focus();
        }
      }, 40);
    }

    function closeReplayConfirmModal() {
      if (replayConfirmModal) replayConfirmModal.classList.remove('active');
      replayConfirmLockUntil = 0;
      if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
      const nameInput = document.getElementById('playerName');
      if (registerModal && registerModal.classList.contains('active') && nameInput) {
        setTimeout(() => nameInput.focus(), 40);
      }
    }

    function restartFullGame() {
      if (replayConfirmModal) replayConfirmModal.classList.remove('active');
      if (registerModal) registerModal.classList.remove('active');
      if (pauseModal) pauseModal.classList.remove('active');
      if (rankingModal) rankingModal.classList.remove('active');
      registerModalLockUntil = 0;
      replayConfirmLockUntil = 0;
      pauseModalLockUntil = 0;
      resetAllInputs();
      ensureFullscreen();
      startOfficialGame(1);
    }

    function openEndModal(isVictory, options = {}) {
      const fromPause = Boolean(options && options.fromPause);
      const customTitle = options && options.title ? options.title : null;
      const lockMs = (options && typeof options.lockMs === 'number')
        ? options.lockMs
        : (fromPause ? 300 : REGISTER_MODAL_LOCK_MS);

      resetAllInputs();
      if (typeof BGM !== 'undefined' && BGM.stop) BGM.stop();
      if (replayConfirmModal) replayConfirmModal.classList.remove('active');
      if (pauseModal) pauseModal.classList.remove('active');
      if (rankingModal) rankingModal.classList.remove('active');
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }

      const titleEl = document.getElementById('modalTitle');
      if (titleEl) {
        if (customTitle) {
          titleEl.textContent = customTitle;
        } else if (fromPause) {
          titleEl.textContent = '🏆 ¡Cargá tus Puntos!';
        } else {
          titleEl.textContent = isVictory
            ? '🏆 ¡Completaste MALVINAS ARCADE!'
            : '🍨 ¡Fin de la Partida!';
        }
      }
      const currentScore = Math.floor(Number(typeof score !== 'undefined' ? score : 0) || 0);
      const canSubmitScore = currentScore > 0;
      document.getElementById('finalScoreText').textContent = currentScore + ' pts';
      const elapsedSec = typeof getRunElapsedSeconds === 'function' ? getRunElapsedSeconds() : 0;
      const finalTimeWrap = document.getElementById('finalTimeWrap');
      const finalTimeText = document.getElementById('finalTimeText');
      if (finalTimeWrap && finalTimeText) {
        if (elapsedSec > 0 && typeof formatPlayTime === 'function') {
          finalTimeText.textContent = '⏱ ' + formatPlayTime(elapsedSec);
          finalTimeWrap.style.display = 'inline';
        } else {
          finalTimeWrap.style.display = 'none';
        }
      }

      const couponBox = document.getElementById('couponBox');
      const couponBadge = document.getElementById('couponBadge');
      const couponDesc = document.getElementById('couponDescText');

      const msgCfg = (typeof CONFIG_MENSAJE_FIN_PARTIDA !== 'undefined') ? CONFIG_MENSAJE_FIN_PARTIDA : {
        titulo: '🏆 ¡CARGÁ TUS PUNTOS SEMANALES!',
        descripcion: 'Podés cargar tus puntos de la semana para participar y ganar increíbles premios solo por jugar.'
      };
      if (canSubmitScore) {
        if (couponBadge) couponBadge.textContent = msgCfg.titulo;
        if (couponDesc) couponDesc.textContent = msgCfg.descripcion;
      } else {
        if (couponBadge) couponBadge.textContent = '🍦 ¡SUMÁ PUNTOS PARA PARTICIPAR!';
        if (couponDesc) couponDesc.textContent = 'Necesitás sumar al menos 1 punto en una partida para cargar tu récord en el ranking semanal.';
      }
      if (couponBox) couponBox.classList.add('visible');

      const nameInput = document.getElementById('playerName');
      const contactInput = document.getElementById('playerContact');
      const btnSave = document.getElementById('btnSaveScore');
      const btnReplay = document.getElementById('btnPlayAgain');
      const errBox = document.getElementById('scoreFormError');
      const formGroups = registerModal ? registerModal.querySelectorAll('#scoreForm .form-group') : [];
      formGroups.forEach((grp) => {
        grp.style.display = canSubmitScore ? '' : 'none';
      });
      if (nameInput) {
        nameInput.value = '';
        nameInput.disabled = !canSubmitScore;
      }
      if (contactInput) {
        contactInput.value = '';
        contactInput.disabled = !canSubmitScore;
      }
      if (btnSave) {
        btnSave.disabled = !canSubmitScore;
        btnSave.style.display = canSubmitScore ? '' : 'none';
      }
      if (errBox) {
        errBox.style.display = 'none';
        errBox.textContent = '';
      }

      registerModalLockUntil = performance.now() + lockMs;
      registerModal.classList.add('active');

      setTimeout(() => {
        if (registerModal && registerModal.classList.contains('active')) {
          if (canSubmitScore && nameInput) {
            nameInput.focus();
          } else if (btnReplay) {
            btnReplay.focus();
          }
        }
      }, fromPause ? 60 : 180);
    }

    const btnPlayAgain = document.getElementById('btnPlayAgain');
    if (btnPlayAgain) {
      btnPlayAgain.addEventListener('click', (e) => {
        if (performance.now() < registerModalLockUntil) {
          e.preventDefault();
          return;
        }
        if (typeof score === 'number' && score > 0) {
          openReplayConfirmModal();
        } else {
          restartFullGame();
        }
      });
    }

    const btnCancelReplay = document.getElementById('btnCancelReplay');
    if (btnCancelReplay) {
      btnCancelReplay.addEventListener('click', (e) => {
        if (performance.now() < replayConfirmLockUntil) {
          e.preventDefault();
          return;
        }
        if (window.MalvinasDB && window.MalvinasDB.trackEvent) {
          window.MalvinasDB.trackEvent('cancel_replay_to_save', {
            score: typeof score === 'number' ? score : 0,
            level: typeof currentLevel === 'number' ? currentLevel : 1
          });
        }
        closeReplayConfirmModal();
      });
    }

    const btnConfirmReplay = document.getElementById('btnConfirmReplay');
    if (btnConfirmReplay) {
      btnConfirmReplay.addEventListener('click', (e) => {
        if (performance.now() < replayConfirmLockUntil) {
          e.preventDefault();
          return;
        }
        if (window.MalvinasDB && window.MalvinasDB.trackEvent) {
          window.MalvinasDB.trackEvent('replay_without_saving', {
            lost_score: typeof score === 'number' ? score : 0,
            level: typeof currentLevel === 'number' ? currentLevel : 1
          });
        }
        restartFullGame();
      });
    }

    const btnEndHome = document.getElementById('btnEndHome');
    if (btnEndHome) {
      btnEndHome.addEventListener('click', (e) => {
        if (performance.now() < registerModalLockUntil) {
          e.preventDefault();
          return;
        }
        goToTitleScreen();
      });
    }

    document.getElementById('manualRegisterBtn').addEventListener('click', () => {
      const currentScore = Math.floor(Number(typeof score !== 'undefined' ? score : 0) || 0);
      if (currentScore <= 0) {
        if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
        if (typeof showExperienceToast === 'function') {
          showExperienceToast('🍦 ¡Jugá una partida y sumá puntos primero para registrar tu récord!', 4000);
        }
        return;
      }
      gameState = 'GAMEOVER';
      openEndModal(false, { title: '🏆 Registrar mi Récord', lockMs: 250 });
    });

    document.getElementById('scoreForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('playerName');
      const contactInput = document.getElementById('playerContact');
      const btnSave = document.getElementById('btnSaveScore');
      const errBox = document.getElementById('scoreFormError');

      const name = nameInput ? nameInput.value.trim() : '';
      const contact = contactInput ? contactInput.value.trim() : '';
      const currentScore = Math.floor(Number(typeof score !== 'undefined' ? score : 0) || 0);
      if (errBox) {
        errBox.style.display = 'none';
        errBox.textContent = '';
      }

      if (currentScore <= 0) {
        if (errBox) {
          errBox.textContent = '⚠️ Necesitás sumar al menos 1 punto para cargar tu récord.';
          errBox.style.display = 'block';
        }
        return;
      }

      if (!name || contact.length < 2) {
        if (errBox) {
          errBox.textContent = '⚠️ Completá tu nombre y tu WhatsApp o Instagram (mínimo 2 caracteres).';
          errBox.style.display = 'block';
        }
        return;
      }

      const originalLabel = btnSave ? btnSave.textContent : '🏆 Cargar Puntos Semanales';
      if (btnSave) {
        btnSave.disabled = true;
        btnSave.textContent = '⏳ Guardando...';
      }

      try {
        const currentPlayTimeSec = typeof getRunElapsedSeconds === 'function' ? getRunElapsedSeconds() : 0;
        await saveScoreToRanking(name, contact, currentScore, currentPlayTimeSec);
        if (typeof score !== 'undefined') score = 0;
        if (typeof conesCollected !== 'undefined') conesCollected = 0;
        if (typeof runElapsedFrames !== 'undefined') runElapsedFrames = 0;
        if (typeof updateHud === 'function') updateHud();
        if (nameInput) nameInput.value = '';
        if (contactInput) contactInput.value = '';
        if (typeof showExperienceToast === 'function') {
          showExperienceToast('🏆 ¡Tus puntos se guardaron en el ranking semanal!', 4000);
        }
        goToTitleScreen();
      } catch (err) {
        console.error('[Juego] Error al guardar puntaje:', err);
        if (errBox) {
          errBox.textContent = '⚠️ ' + (err && err.message ? err.message : 'No se pudo guardar el puntaje. Revisá tu conexión.');
          errBox.style.display = 'block';
        }
      } finally {
        if (btnSave) {
          btnSave.disabled = false;
          btnSave.textContent = originalLabel;
        }
      }
    });

    // PANEL DE ADMINISTRADOR / DUEÑO (PROTEGIDO CON FIREBASE AUTH)
    const adminLoginModal = document.getElementById('adminLoginModal');
    const adminLoginForm = document.getElementById('adminLoginForm');
    const adminPasswordInput = document.getElementById('adminPasswordInput');
    const adminLoginError = document.getElementById('adminLoginError');
    const toggleAdminPwdBtn = document.getElementById('toggleAdminPwdBtn');
    const closeAdminLoginBtn = document.getElementById('closeAdminLoginBtn');
    const btnAdminLoginSubmit = document.getElementById('btnAdminLoginSubmit');

    const changePasswordModal = document.getElementById('changePasswordModal');
    const changePasswordForm = document.getElementById('changePasswordForm');
    const openChangePasswordBtn = document.getElementById('openChangePasswordBtn');
    const closeChangePwdBtn = document.getElementById('closeChangePwdBtn');
    const changePwdError = document.getElementById('changePwdError');
    const changePwdSuccess = document.getElementById('changePwdSuccess');
    const btnChangePwdSubmit = document.getElementById('btnChangePwdSubmit');
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');

    const ADMIN_LOCK_STORAGE_KEY = 'malvinas_admin_auth_guard_v1';
    const ADMIN_MAX_ATTEMPTS = 10;
    const ADMIN_LOCK_DURATIONS_MS = [5 * 60 * 1000, 15 * 60 * 1000, 30 * 60 * 1000];
    let adminGuardMemory = { fails: 0, lockLevel: 0, lockUntil: 0 };
    let adminLockTimer = null;

    function readAdminGuardState() {
      try {
        const raw = localStorage.getItem(ADMIN_LOCK_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            adminGuardMemory = {
              fails: Math.max(0, Number(parsed.fails) || 0),
              lockLevel: Math.max(0, Number(parsed.lockLevel) || 0),
              lockUntil: Math.max(0, Number(parsed.lockUntil) || 0)
            };
          }
        }
      } catch (e) {}
      return { ...adminGuardMemory };
    }

    function writeAdminGuardState(next) {
      adminGuardMemory = {
        fails: Math.max(0, Number(next.fails) || 0),
        lockLevel: Math.max(0, Number(next.lockLevel) || 0),
        lockUntil: Math.max(0, Number(next.lockUntil) || 0)
      };
      try {
        localStorage.setItem(ADMIN_LOCK_STORAGE_KEY, JSON.stringify(adminGuardMemory));
      } catch (e) {}
    }

    function resetAdminGuardState() {
      writeAdminGuardState({ fails: 0, lockLevel: 0, lockUntil: 0 });
      try {
        localStorage.removeItem(ADMIN_LOCK_STORAGE_KEY);
      } catch (e) {}
      stopAdminLockTimer();
    }

    function stopAdminLockTimer() {
      if (adminLockTimer) {
        clearInterval(adminLockTimer);
        adminLockTimer = null;
      }
    }

    function getAdminLockRemainingMs() {
      const st = readAdminGuardState();
      return Math.max(0, st.lockUntil - Date.now());
    }

    function formatLockCountdown(ms) {
      const totalSec = Math.max(1, Math.ceil(ms / 1000));
      const min = Math.floor(totalSec / 60);
      const sec = totalSec % 60;
      return `${min}:${String(sec).padStart(2, '0')}`;
    }

    function syncAdminLockUi() {
      stopAdminLockTimer();
      const remaining = getAdminLockRemainingMs();
      const locked = remaining > 0;

      if (adminPasswordInput) adminPasswordInput.disabled = locked;
      if (toggleAdminPwdBtn) toggleAdminPwdBtn.disabled = locked;
      if (btnAdminLoginSubmit) {
        btnAdminLoginSubmit.disabled = locked;
        btnAdminLoginSubmit.textContent = locked ? '🔒 Bloqueado' : '🔓 Entrar al Panel';
      }

      if (locked) {
        if (adminLoginError) {
          adminLoginError.textContent = `🔒 Demasiados intentos fallidos. Volvé a intentar en ${formatLockCountdown(remaining)}.`;
          adminLoginError.style.display = 'block';
        }
        adminLockTimer = setInterval(() => {
          const left = getAdminLockRemainingMs();
          if (left <= 0) {
            stopAdminLockTimer();
            if (adminPasswordInput) adminPasswordInput.disabled = false;
            if (toggleAdminPwdBtn) toggleAdminPwdBtn.disabled = false;
            if (btnAdminLoginSubmit) {
              btnAdminLoginSubmit.disabled = false;
              btnAdminLoginSubmit.textContent = '🔓 Entrar al Panel';
            }
            if (adminLoginError) {
              adminLoginError.style.display = 'none';
              adminLoginError.textContent = '';
            }
            if (adminLoginModal && adminLoginModal.classList.contains('active') && adminPasswordInput) {
              adminPasswordInput.focus();
            }
          } else if (adminLoginError) {
            adminLoginError.textContent = `🔒 Demasiados intentos fallidos. Volvé a intentar en ${formatLockCountdown(left)}.`;
            adminLoginError.style.display = 'block';
          }
        }, 1000);
      }
      return locked;
    }

    function openAdminAccess() {
      if (rankingModal) rankingModal.classList.remove('active');
      if (window.MalvinasDB && window.MalvinasDB.isAdminLoggedIn()) {
        renderRanking();
        if (adminModal) adminModal.classList.add('active');
        return;
      }
      if (adminLoginError) {
        adminLoginError.style.display = 'none';
        adminLoginError.textContent = '';
      }
      if (adminPasswordInput) {
        adminPasswordInput.value = '';
        adminPasswordInput.type = 'password';
      }
      if (toggleAdminPwdBtn) toggleAdminPwdBtn.textContent = '👁️';
      const locked = syncAdminLockUi();
      if (adminLoginModal) {
        adminLoginModal.classList.add('active');
        if (!locked) {
          setTimeout(() => {
            if (adminPasswordInput && !adminPasswordInput.disabled) adminPasswordInput.focus();
          }, 60);
        }
      }
    }

    const openAdminBtn = document.getElementById('openAdminBtn');
    if (openAdminBtn) {
      openAdminBtn.addEventListener('click', openAdminAccess);
    }

    if (toggleAdminPwdBtn && adminPasswordInput) {
      toggleAdminPwdBtn.addEventListener('click', () => {
        if (adminPasswordInput.disabled) return;
        const isHidden = adminPasswordInput.type === 'password';
        adminPasswordInput.type = isHidden ? 'text' : 'password';
        toggleAdminPwdBtn.textContent = isHidden ? '🙈' : '👁️';
      });
    }

    if (closeAdminLoginBtn) {
      closeAdminLoginBtn.addEventListener('click', () => {
        stopAdminLockTimer();
        if (adminLoginModal) adminLoginModal.classList.remove('active');
      });
    }

    if (adminLoginForm) {
      adminLoginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!window.MalvinasDB) return;
        if (syncAdminLockUi()) return;

        const pwd = adminPasswordInput ? adminPasswordInput.value : '';
        if (adminLoginError) {
          adminLoginError.style.display = 'none';
          adminLoginError.textContent = '';
        }
        const origText = '🔓 Entrar al Panel';
        if (btnAdminLoginSubmit) {
          btnAdminLoginSubmit.disabled = true;
          btnAdminLoginSubmit.textContent = '⏳ Verificando...';
        }
        try {
          const res = await window.MalvinasDB.loginAdmin(pwd);
          if (res.ok) {
            resetAdminGuardState();
            if (adminPasswordInput) adminPasswordInput.value = '';
            if (adminLoginModal) adminLoginModal.classList.remove('active');
            renderRanking();
            if (adminModal) adminModal.classList.add('active');
          } else {
            if (res.code === 'auth/network-request-failed') {
              if (adminLoginError) {
                adminLoginError.textContent = '⚠️ ' + (res.error || 'Sin conexión a internet.');
                adminLoginError.style.display = 'block';
              }
            } else {
              const st = readAdminGuardState();
              if (res.code === 'auth/too-many-requests') {
                const lvl = Math.min(Math.max(1, st.lockLevel + 1), ADMIN_LOCK_DURATIONS_MS.length);
                const duration = ADMIN_LOCK_DURATIONS_MS[lvl - 1];
                writeAdminGuardState({ fails: 0, lockLevel: lvl, lockUntil: Date.now() + duration });
                if (adminPasswordInput) adminPasswordInput.value = '';
                syncAdminLockUi();
              } else {
                const nextFails = st.fails + 1;
                if (nextFails >= ADMIN_MAX_ATTEMPTS) {
                  const duration = ADMIN_LOCK_DURATIONS_MS[Math.min(st.lockLevel, ADMIN_LOCK_DURATIONS_MS.length - 1)];
                  writeAdminGuardState({
                    fails: 0,
                    lockLevel: Math.min(st.lockLevel + 1, ADMIN_LOCK_DURATIONS_MS.length),
                    lockUntil: Date.now() + duration
                  });
                  if (adminPasswordInput) adminPasswordInput.value = '';
                  syncAdminLockUi();
                } else {
                  const leftAttempts = ADMIN_MAX_ATTEMPTS - nextFails;
                  writeAdminGuardState({ fails: nextFails, lockLevel: st.lockLevel, lockUntil: 0 });
                  if (adminPasswordInput) {
                    adminPasswordInput.value = '';
                    adminPasswordInput.focus();
                  }
                  if (adminLoginError) {
                    const intentoTxt = leftAttempts === 1 ? '1 intento' : `${leftAttempts} intentos`;
                    adminLoginError.textContent = `⚠️ Contraseña incorrecta. Te queda${leftAttempts === 1 ? '' : 'n'} ${intentoTxt}.`;
                    adminLoginError.style.display = 'block';
                  }
                }
              }
            }
          }
        } finally {
          if (getAdminLockRemainingMs() <= 0 && btnAdminLoginSubmit) {
            btnAdminLoginSubmit.disabled = false;
            btnAdminLoginSubmit.textContent = origText;
          }
        }
      });
    }

    document.getElementById('closeAdminBtn').addEventListener('click', () => {
      adminModal.classList.remove('active');
    });

    if (adminLogoutBtn) {
      adminLogoutBtn.addEventListener('click', async () => {
        if (window.MalvinasDB) {
          await window.MalvinasDB.logoutAdmin();
        }
        if (adminModal) adminModal.classList.remove('active');
        if (typeof showExperienceToast === 'function') {
          showExperienceToast('🔒 Sesión de administrador cerrada.', 3200);
        }
      });
    }

    // Cambiar contraseña desde el panel Admin
    if (openChangePasswordBtn) {
      openChangePasswordBtn.addEventListener('click', () => {
        if (changePwdError) { changePwdError.style.display = 'none'; changePwdError.textContent = ''; }
        if (changePwdSuccess) { changePwdSuccess.style.display = 'none'; changePwdSuccess.textContent = ''; }
        if (changePasswordForm) changePasswordForm.reset();
        if (changePasswordModal) {
          changePasswordModal.classList.add('active');
          setTimeout(() => {
            const cur = document.getElementById('currentAdminPwd');
            if (cur) cur.focus();
          }, 60);
        }
      });
    }

    if (closeChangePwdBtn) {
      closeChangePwdBtn.addEventListener('click', () => {
        if (changePasswordModal) changePasswordModal.classList.remove('active');
      });
    }

    if (changePasswordForm) {
      changePasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!window.MalvinasDB) return;
        const currentPwd = document.getElementById('currentAdminPwd').value;
        const newPwd = document.getElementById('newAdminPwd').value;
        const confirmPwd = document.getElementById('confirmAdminPwd').value;

        if (changePwdError) { changePwdError.style.display = 'none'; changePwdError.textContent = ''; }
        if (changePwdSuccess) { changePwdSuccess.style.display = 'none'; changePwdSuccess.textContent = ''; }

        if (newPwd !== confirmPwd) {
          if (changePwdError) {
            changePwdError.textContent = '⚠️ Las contraseñas nuevas no coinciden.';
            changePwdError.style.display = 'block';
          }
          return;
        }
        if (newPwd.length < 6) {
          if (changePwdError) {
            changePwdError.textContent = '⚠️ La nueva contraseña debe tener al menos 6 caracteres.';
            changePwdError.style.display = 'block';
          }
          return;
        }

        const origText = btnChangePwdSubmit ? btnChangePwdSubmit.textContent : '💾 Guardar Contraseña';
        if (btnChangePwdSubmit) {
          btnChangePwdSubmit.disabled = true;
          btnChangePwdSubmit.textContent = '⏳ Guardando...';
        }
        try {
          const res = await window.MalvinasDB.changeAdminPassword(currentPwd, newPwd);
          if (res.ok) {
            changePasswordForm.reset();
            if (changePwdSuccess) {
              changePwdSuccess.textContent = '✅ ¡Contraseña actualizada con éxito!';
              changePwdSuccess.style.display = 'block';
            }
            setTimeout(() => {
              if (changePasswordModal) changePasswordModal.classList.remove('active');
            }, 1300);
          } else if (changePwdError) {
            changePwdError.textContent = '⚠️ ' + (res.error || 'No se pudo cambiar la contraseña.');
            changePwdError.style.display = 'block';
          }
        } finally {
          if (btnChangePwdSubmit) {
            btnChangePwdSubmit.disabled = false;
            btnChangePwdSubmit.textContent = origText;
          }
        }
      });
    }

    // Eliminar un registro individual desde la tabla Admin
    const adminTableBodyEl = document.getElementById('adminTableBody');
    if (adminTableBodyEl) {
      adminTableBodyEl.addEventListener('click', async (e) => {
        const delBtn = e.target.closest('.btn-delete-row');
        if (!delBtn || !window.MalvinasDB || !window.MalvinasDB.isAdminLoggedIn()) return;
        const entryId = delBtn.getAttribute('data-entry-id');
        if (!entryId) return;
        if (!confirm('¿Eliminar este puntaje del ranking semanal?')) return;
        delBtn.disabled = true;
        try {
          await window.MalvinasDB.deleteEntry(entryId);
          if (typeof showExperienceToast === 'function') {
            showExperienceToast('🗑️ Registro eliminado del ranking.', 3000);
          }
        } catch (err) {
          console.error('[Admin] Error al eliminar registro:', err);
          alert('No se pudo eliminar el registro. Revisá tu conexión.');
          delBtn.disabled = false;
        }
      });
    }

    function formatPlayTimeCsv(totalSeconds) {
      if (typeof totalSeconds !== 'number' || !Number.isFinite(totalSeconds) || totalSeconds < 0) return '—';
      const sec = Math.floor(totalSeconds);
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
      if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
      return `${s}s`;
    }

    // Exportar Clientes a Excel (CSV con BOM UTF-8)
    document.getElementById('exportCsvBtn').addEventListener('click', () => {
      if (!window.MalvinasDB || !window.MalvinasDB.isAdminLoggedIn()) return;
      const list = getAdminRanking();
      let csv = '\uFEFFPosicion,Nombre,WhatsApp_o_Instagram,Puntaje,Tiempo,Tiempo_Seg,Estado\n';
      list.forEach((item, idx) => {
        const status = item.verified ? 'Verificado' : 'Revisar';
        const hasTime = typeof item.playTimeSec === 'number' && Number.isFinite(item.playTimeSec) && item.playTimeSec >= 0;
        const timeStr = hasTime ? formatPlayTimeCsv(item.playTimeSec) : '—';
        const timeSec = hasTime ? Math.floor(item.playTimeSec) : '';
        csv += `${idx + 1},"${String(item.name || '').replace(/"/g, '""')}","${String(item.contact || '').replace(/"/g, '""')}",${item.score},"${timeStr}",${timeSec},${status}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'clientes_sorteo_heladeria_malvinas.csv';
      a.click();
      URL.revokeObjectURL(url);
    });

    // Reiniciar Ranking para nuevo sorteo (borra en Firestore)
    document.getElementById('resetRankingBtn').addEventListener('click', async () => {
      if (!window.MalvinasDB || !window.MalvinasDB.isAdminLoggedIn()) return;
      if (!confirm('¿Reiniciar toda la tabla de posiciones en la base de datos para comenzar un nuevo sorteo semanal? Esta acción no se puede deshacer.')) return;
      const btn = document.getElementById('resetRankingBtn');
      const origText = btn ? btn.textContent : '🔄 Reiniciar Sorteo';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Reiniciando...';
      }
      try {
        await window.MalvinasDB.resetAllRankings();
        if (typeof showExperienceToast === 'function') {
          showExperienceToast('🔄 Ranking semanal reiniciado correctamente.', 3800);
        }
      } catch (err) {
        console.error('[Admin] Error al reiniciar ranking:', err);
        alert('No se pudo reiniciar el sorteo. Revisá tu conexión.');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = origText;
        }
      }
    });

            /**************************************************************
     * 8. SISTEMA DE PANTALLAS ARCADE, PANTALLA COMPLETA & MODALES
     **************************************************************/
    const arcadeTitleScreen = document.getElementById('arcadeTitleScreen');
    const arcadeLoadingScreen = document.getElementById('arcadeLoadingScreen');
    const arcadeGameScreen = document.getElementById('arcadeGameScreen');
    const rankingModal = document.getElementById('rankingModal');
    const configModal = document.getElementById('configModal');
    const pauseModal = document.getElementById('pauseModal');

    let loadingTimerId = null;
    let loadingIntervalId = null;
    let intentionalFsToggle = false;

    function pauseGame() {
      if (!arcadeGameScreen || arcadeGameScreen.style.display === 'none') return;
      if (typeof gameState === 'undefined' || gameState !== 'PLAYING') return;
      if (document.querySelector('.modal-overlay.active')) return;

      gameState = 'PAUSED';
      resetAllInputs();
      if (typeof BGM !== 'undefined' && BGM.stop) BGM.stop();
      if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
      if (pauseModal) {
        const currentScore = Math.floor(Number(typeof score !== 'undefined' ? score : 0) || 0);
        const pauseScoreText = document.getElementById('pauseScoreText');
        if (pauseScoreText) {
          pauseScoreText.textContent = currentScore + ' pts';
        }
        const elapsedSec = typeof getRunElapsedSeconds === 'function' ? getRunElapsedSeconds() : 0;
        const pauseTimeWrap = document.getElementById('pauseTimeWrap');
        const pauseTimeText = document.getElementById('pauseTimeText');
        if (pauseTimeWrap && pauseTimeText) {
          if (elapsedSec > 0 && typeof formatPlayTime === 'function') {
            pauseTimeText.textContent = '⏱ ' + formatPlayTime(elapsedSec);
            pauseTimeWrap.style.display = 'inline';
          } else {
            pauseTimeWrap.style.display = 'none';
          }
        }
        const btnPauseSave = document.getElementById('btnPauseSaveScore');
        if (btnPauseSave) {
          btnPauseSave.disabled = currentScore <= 0;
          btnPauseSave.title = currentScore <= 0 ? 'Sumá al menos 1 punto para cargar tu récord' : '';
        }
        pauseModalLockUntil = performance.now() + PAUSE_MODAL_LOCK_MS;
        pauseModal.classList.add('active');
        setTimeout(() => {
          const btnResume = document.getElementById('btnResumeGame');
          if (pauseModal && pauseModal.classList.contains('active') && btnResume) btnResume.focus();
        }, 40);
      }
    }

    function resumeGame() {
      if (typeof gameState === 'undefined' || gameState !== 'PAUSED') return;
      pauseModalLockUntil = 0;
      if (pauseModal) pauseModal.classList.remove('active');
      if (typeof lastFrameTime !== 'undefined') lastFrameTime = 0;
      if (typeof frameAccumulator !== 'undefined') frameAccumulator = 0;
      gameState = 'PLAYING';
      if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
      if (soundEnabled && typeof BGM !== 'undefined' && BGM.start) BGM.start();
    }

    // Cambiar entre Pantalla de Inicio (Title Screen), Carga y Juego
    function showArcadeScreen(view) {
      if (view === 'game') {
        if (arcadeTitleScreen) arcadeTitleScreen.style.display = 'none';
        if (arcadeLoadingScreen) arcadeLoadingScreen.style.display = 'none';
        if (arcadeGameScreen) arcadeGameScreen.style.display = 'flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (view === 'loading') {
        if (arcadeTitleScreen) arcadeTitleScreen.style.display = 'none';
        if (arcadeGameScreen) arcadeGameScreen.style.display = 'none';
        if (arcadeLoadingScreen) arcadeLoadingScreen.style.display = 'flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        if (loadingTimerId) { clearTimeout(loadingTimerId); loadingTimerId = null; }
        if (loadingIntervalId) { clearInterval(loadingIntervalId); loadingIntervalId = null; }
        if (pauseModal) pauseModal.classList.remove('active');
        if (replayConfirmModal) replayConfirmModal.classList.remove('active');
        if (registerModal) registerModal.classList.remove('active');
        resetAllInputs();
        if (typeof gameState !== 'undefined') gameState = 'TITLE';
        if (arcadeTitleScreen) arcadeTitleScreen.style.display = 'block';
        if (arcadeGameScreen) arcadeGameScreen.style.display = 'none';
        if (arcadeLoadingScreen) arcadeLoadingScreen.style.display = 'none';
        BGM.stop();
        renderRanking();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => {
          if (typeof updateMenuSelection === 'function') {
            updateMenuSelection(currentTitleMenuIdx, false);
          }
        }, 60);
      }
    }

    // PANTALLA COMPLETA NATIVA (FULLSCREEN API)
    function toggleFullscreen() {
      intentionalFsToggle = true;
      setTimeout(() => { intentionalFsToggle = false; }, 450);
      const target = document.documentElement || document.getElementById('arcadeStage');
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const req = target.requestFullscreen || target.webkitRequestFullscreen || target.mozRequestFullScreen || target.msRequestFullscreen;
        if (req) {
          req.call(target).catch(() => {
            const stage = document.getElementById('arcadeStage');
            if (stage && stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
          });
        }
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
        if (exit) {
          exit.call(document).catch(() => {});
        }
      }
    }

    // Activar Pantalla Completa automáticamente para todos los niveles
    async function ensureFullscreen() {
      try {
        const target = document.documentElement || document.getElementById('arcadeStage');
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          const req = target.requestFullscreen || target.webkitRequestFullscreen || target.mozRequestFullScreen || target.msRequestFullscreen;
          if (req) {
            await req.call(target).catch(() => {
              const stage = document.getElementById('arcadeStage');
              if (stage && stage.requestFullscreen) return stage.requestFullscreen().catch(() => {});
            });
          }
        }
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape').catch(() => {});
        }
      } catch (e) {}
    }
    window.ensureFullscreen = ensureFullscreen;

    function updateFsButtons() {
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      const label = isFs ? '🗗 Salir Pantalla Completa' : '⛶ Pantalla Completa';
      const btns = [
        document.getElementById('quickFsBtn'),
        document.getElementById('btnGameFs'),
        document.getElementById('cfgFsToggle')
      ];
      btns.forEach(b => {
        if (b) b.textContent = label;
      });
    }

    function handleFullscreenChange() {
      updateFsButtons();
      // En navegadores, presionar ESC en pantalla completa sale del fullscreen sin disparar keydown:
      // pausamos automáticamente para que ESC siempre pause al primer toque.
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (!isFs && !intentionalFsToggle && typeof gameState !== 'undefined' && gameState === 'PLAYING') {
        pauseGame();
      }
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    // Conectar botones de Pantalla Completa
    ['quickFsBtn', 'btnGameFs', 'cfgFsToggle'].forEach(id => {
      const b = document.getElementById(id);
      if (b) b.addEventListener('click', toggleFullscreen);
    });

    // Asegurar resolución pura 16:9 sin distorsión
    try {
      localStorage.removeItem('malvinas_arcade_stretch');
      if (arcadeGameScreen) arcadeGameScreen.classList.remove('mode-full-width');
    } catch(e) {}

    const LEVEL_DATA = {
      1: { title: 'NIVEL 1', subtitle: 'DIQUE LOS SAUCES' },
      2: { title: 'NIVEL 2', subtitle: 'SUPERDOMO — PARQUE DE LA CIUDAD' },
      3: { title: 'NIVEL 3', subtitle: 'CENTRO — BATALLA FINAL' }
    };

    // Iniciar Juego Oficial con Pantalla de Carga Retro y Poses de Analía (Aplica Pantalla Completa)
    function startOfficialGame(levelNum = 1, keepState = false) {
      ensureFullscreen();
      if (loadingTimerId) { clearTimeout(loadingTimerId); loadingTimerId = null; }
      if (loadingIntervalId) { clearInterval(loadingIntervalId); loadingIntervalId = null; }

      currentLevel = levelNum;
      if (!keepState) {
        score = (levelNum - 1) * 600;
        conesCollected = 0;
        lives = 3;
        if (typeof runElapsedFrames !== 'undefined') runElapsedFrames = 0;
      }
      player.superMode = false;
      player.superPersistent = false;
      player.superTimer = 0;
      player.superShotsLeft = 0;
      gameState = 'LOADING';
      buildLevel(levelNum);
      if (window.MalvinasDB && window.MalvinasDB.trackEvent) {
        window.MalvinasDB.trackEvent('level_start', {
          level_name: 'nivel_' + levelNum,
          level: levelNum,
          is_new_run: !keepState
        });
      }

      // Mostrar pantalla de carga retro arcade
      showArcadeScreen('loading');

      const lvlInfo = LEVEL_DATA[levelNum] || { title: `NIVEL ${levelNum}`, subtitle: 'AVENTURA ARTESANAL' };
      const loadingLevelTitle = document.getElementById('loadingLevelTitle');
      const loadingLevelSubtitle = document.getElementById('loadingLevelSubtitle');
      const loadingAnaliaImg = document.getElementById('loadingAnaliaImg');
      const loadingBarFill = document.getElementById('loadingBarFill');
      if (loadingLevelTitle) loadingLevelTitle.textContent = lvlInfo.title;
      if (loadingLevelSubtitle) loadingLevelSubtitle.textContent = lvlInfo.subtitle;

      // Sonido de inicio retro
      if (soundEnabled) SFX.powerup();

      // Poses de Analía durante la carga
      const poses = [
        'sprites/analia_quieto.png?v=3',
        'sprites/analia_correr_1.png?v=3',
        'sprites/analia_correr_2.png?v=3',
        'sprites/analia_correr_3.png?v=3',
        'sprites/analia_correr_4.png?v=3',
        'sprites/analia_salto.png?v=3',
        'sprites/analia_disparo.png?v=3',
        'sprites/analia_victoria.png?v=3'
      ];

      let poseIdx = 0;
      const stepMs = 630; // ~5.04 segundos (2 segundos más que antes)
      const totalSteps = poses.length;
      const totalDuration = totalSteps * stepMs; // ~5.04s

      const applyPose = (idx) => {
        const spriteSrc = poses[idx % poses.length];
        if (loadingAnaliaImg) {
          loadingAnaliaImg.src = spriteSrc;
          loadingAnaliaImg.classList.remove('pulse-swap');
          void loadingAnaliaImg.offsetWidth;
          loadingAnaliaImg.classList.add('pulse-swap');
        }

        const progressPercent = Math.min(100, Math.round(((idx + 1) / totalSteps) * 100));
        if (loadingBarFill) loadingBarFill.style.width = progressPercent + '%';

        if (soundEnabled && idx > 0 && idx < totalSteps - 1) {
          playTone(340 + idx * 45, 'triangle', 0.05, 0.04);
        }
      };

      // Iniciar primera pose
      applyPose(0);

      loadingIntervalId = setInterval(() => {
        poseIdx++;
        if (poseIdx < totalSteps) {
          applyPose(poseIdx);
        }
      }, stepMs);

      // Concluir la carga tras ~5 segundos e ingresar a la partida
      loadingTimerId = setTimeout(() => {
        if (loadingIntervalId) { clearInterval(loadingIntervalId); loadingIntervalId = null; }
        loadingTimerId = null;

        if (loadingBarFill) loadingBarFill.style.width = '100%';
        setTimeout(() => {
          showArcadeScreen('game');
          gameState = 'PLAYING';
          if (soundEnabled) { SFX.cone(); BGM.start(); }
        }, 160);
      }, totalDuration);
    }
    window.startOfficialGame = startOfficialGame;

    // BOTONES EN EL FONDO PIXEL ART (HITBOXES)
    const btnTitlePlay = document.getElementById('btnTitlePlay');
    if (btnTitlePlay) {
      btnTitlePlay.addEventListener('click', () => {
        attemptLockLandscape();
        startOfficialGame(1);
      });
    }

    const btnTitleOptions = document.getElementById('btnTitleOptions');
    if (btnTitleOptions) {
      btnTitleOptions.addEventListener('click', () => {
        if (soundEnabled) SFX.blip();
        if (configModal) configModal.classList.add('active');
      });
    }

    const btnTitleExit = document.getElementById('btnTitleExit');
    if (btnTitleExit) {
      btnTitleExit.addEventListener('click', () => {
        if (soundEnabled) SFX.blip();
        renderRanking();
        if (rankingModal) rankingModal.classList.add('active');
      });
    }

    // BOTONES RÁPIDOS SUPERIORES EN TITLE SCREEN
    const quickRankingBtn = document.getElementById('quickRankingBtn');
    if (quickRankingBtn) {
      quickRankingBtn.addEventListener('click', () => {
        if (soundEnabled) SFX.blip();
        renderRanking();
        if (rankingModal) rankingModal.classList.add('active');
      });
    }

    const quickSoundBtn = document.getElementById('quickSoundBtn');
    function updateSoundUi() {
      const text = soundEnabled ? '🔊 Sonido: ON' : '🔇 Sonido: OFF';
      if (quickSoundBtn) quickSoundBtn.textContent = text;
      const cfgBtn = document.getElementById('cfgSoundToggle');
      if (cfgBtn) cfgBtn.textContent = soundEnabled ? 'Sonido: ON' : 'Sonido: OFF';
      if (!soundEnabled) {
        BGM.stop();
      } else if (gameState === 'PLAYING') {
        BGM.start();
      }
    }

    if (quickSoundBtn) {
      quickSoundBtn.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        updateSoundUi();
        if (soundEnabled) SFX.cone();
      });
    }
    const cfgSoundToggle = document.getElementById('cfgSoundToggle');
    if (cfgSoundToggle) {
      cfgSoundToggle.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        updateSoundUi();
        if (soundEnabled) SFX.cone();
      });
    }

    // Botones del juego para pausar, volver o configurar
    const btnGamePause = document.getElementById('btnGamePause');
    if (btnGamePause) {
      btnGamePause.addEventListener('click', () => {
        if (gameState === 'PAUSED') resumeGame();
        else pauseGame();
      });
    }

    const btnResumeGame = document.getElementById('btnResumeGame');
    if (btnResumeGame) {
      btnResumeGame.addEventListener('click', () => {
        if (performance.now() < pauseModalLockUntil) return;
        resumeGame();
      });
    }

    const btnPauseSaveScore = document.getElementById('btnPauseSaveScore');
    if (btnPauseSaveScore) {
      btnPauseSaveScore.addEventListener('click', () => {
        if (performance.now() < pauseModalLockUntil) return;
        const currentScore = Math.floor(Number(typeof score !== 'undefined' ? score : 0) || 0);
        if (currentScore <= 0) {
          if (typeof showExperienceToast === 'function') {
            showExperienceToast('🍦 Sumá al menos 1 punto antes de cargar tu récord.', 3600);
          }
          return;
        }
        if (pauseModal) pauseModal.classList.remove('active');
        gameState = 'GAMEOVER';
        openEndModal(false, { fromPause: true, title: '🏆 ¡Cargá tus Puntos!' });
      });
    }

    const btnPauseHome = document.getElementById('btnPauseHome');
    if (btnPauseHome) {
      btnPauseHome.addEventListener('click', () => {
        if (performance.now() < pauseModalLockUntil) return;
        goToTitleScreen();
      });
    }

    const btnGameHome = document.getElementById('btnGameHome');
    if (btnGameHome) {
      btnGameHome.addEventListener('click', () => goToTitleScreen());
    }

    const btnGameConfig = document.getElementById('btnGameConfig');
    if (btnGameConfig) {
      btnGameConfig.addEventListener('click', () => {
        if (configModal) configModal.classList.add('active');
      });
    }

    // ==============================================================
    // SISTEMA DE NAVEGACIÓN RETRO POR TECLADO EN PANTALLA DE INICIO
    // ==============================================================
    const titleMenuCursor = document.getElementById('titleMenuCursor');
    const titleNavTicker = document.getElementById('titleNavTicker');
    let currentTitleMenuIdx = 0;

    const titleMenuItems = [
      {
        id: 'btnTitlePlay',
        name: 'JUGAR',
        ticker: '🍦 ▶ JUGAR — ¡Iniciá la aventura de Analía y Malvi para salvar la heladería!',
        action: () => {
          attemptLockLandscape();
          startOfficialGame(1);
        }
      },
      {
        id: 'btnTitleOptions',
        name: 'OPCIONES',
        ticker: '⚙️ ▶ OPCIONES — Configurá sonido retro, pantalla completa y elegí los Niveles 1, 2 o 3',
        action: () => {
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
          if (configModal) configModal.classList.add('active');
        }
      },
      {
        id: 'btnTitleExit',
        name: 'SALÓN DE LA FAMA',
        action: () => {
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
          renderRanking();
          if (rankingModal) rankingModal.classList.add('active');
        }
      },
      {
        id: 'quickRankingBtn',
        name: 'RÉCORDS TOP 10',
        action: () => {
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
          renderRanking();
          if (rankingModal) rankingModal.classList.add('active');
        }
      },
      {
        id: 'quickFsBtn',
        name: 'PANTALLA COMPLETA',
        ticker: '⛶ ▶ PANTALLA COMPLETA — Alternar modo pantalla completa panorámica inmersiva',
        action: () => {
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
          toggleFullscreen();
        }
      },
      {
        id: 'quickSoundBtn',
        name: 'SONIDO ON / OFF',
        ticker: '🔊 ▶ SONIDO — Activar o silenciar música retro chiptune y efectos de sonido',
        action: () => {
          soundEnabled = !soundEnabled;
          updateSoundUi();
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.cone) SFX.cone();
        }
      }
    ];

    function updateMenuSelection(idx, playSound = false) {
      if (!arcadeTitleScreen || arcadeTitleScreen.style.display === 'none') return;
      currentTitleMenuIdx = (idx + titleMenuItems.length) % titleMenuItems.length;
      const item = titleMenuItems[currentTitleMenuIdx];
      if (!item) return;

      // Quitar clase seleccionada a todos los botones
      titleMenuItems.forEach(m => {
        const el = document.getElementById(m.id);
        if (el) el.classList.remove('menu-selected');
      });

      const activeEl = document.getElementById(item.id);
      if (activeEl) {
        activeEl.classList.add('menu-selected');

        // Posicionar el cursor retro alineado con el botón seleccionado
        if (titleMenuCursor) {
          titleMenuCursor.style.display = 'flex';
          const rect = activeEl.getBoundingClientRect();
          const parentRect = arcadeTitleScreen.getBoundingClientRect();

          const isTopBar = currentTitleMenuIdx >= 3;
          const offsetX = isTopBar ? 38 : 52;
          const left = Math.max(8, rect.left - parentRect.left - offsetX);
          const top = rect.top - parentRect.top + (rect.height / 2) - 18;

          titleMenuCursor.style.transform = `translate3d(${left}px, ${top}px, 0)`;
        }
      }

      // Actualizar texto explicativo inferior en tiempo real
      if (titleNavTicker && item.ticker) {
        titleNavTicker.textContent = item.ticker;
      }

      // Efecto de sonido retro al cambiar de opción
      if (playSound && soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) {
        SFX.cursor();
      }
    }

    // Sincronizar hover del mouse para que mueva el cursor automáticamente
    titleMenuItems.forEach((item, i) => {
      const el = document.getElementById(item.id);
      if (el) {
        el.addEventListener('mouseenter', () => updateMenuSelection(i, false));
      }
    });

    // Reajustar posición del cursor cuando la ventana cambia de tamaño o entra a pantalla completa
    window.addEventListener('resize', () => {
      if (arcadeTitleScreen && arcadeTitleScreen.style.display !== 'none') {
        updateMenuSelection(currentTitleMenuIdx, false);
      }
    });

    // Navegación fluida por teclado para el Modal de Fin de Partida / Cargar Puntos
    function handleRegisterModalKeys(e) {
      const nameInput = document.getElementById('playerName');
      const contactInput = document.getElementById('playerContact');
      const btnSave = document.getElementById('btnSaveScore');
      const btnReplay = document.getElementById('btnPlayAgain');
      const btnHome = document.getElementById('btnEndHome');
      const actionBtns = [btnSave, btnReplay, btnHome].filter((el) => el && !el.disabled && el.style.display !== 'none');
      const inputsEnabled = Boolean(nameInput && !nameInput.disabled && contactInput && !contactInput.disabled);

      const isInput = (document.activeElement && document.activeElement.tagName === 'INPUT');
      const activeEl = document.activeElement;
      const isLocked = performance.now() < registerModalLockUntil;

      // ESCAPE -> Nunca cerrar ni reiniciar por accidente (evita que se olviden de cargar puntos)
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        return;
      }

      // Evitar que toques rápidos al terminar la partida disparen botones o salteen la carga de puntos
      if (isLocked) {
        if (!isInput || ['Enter', 'ArrowUp', 'ArrowDown'].includes(e.key) || e.code === 'Enter') {
          e.preventDefault();
        }
        return;
      }

      // FLECHA ABAJO / S (solo cuando no escribe en input de texto)
      if (e.key === 'ArrowDown' || (!isInput && e.code === 'KeyS')) {
        e.preventDefault();
        if (!inputsEnabled) {
          const curIdx = actionBtns.indexOf(activeEl);
          const nextBtn = curIdx === -1 ? actionBtns[0] : actionBtns[(curIdx + 1) % actionBtns.length];
          if (nextBtn) nextBtn.focus();
        } else if (activeEl === nameInput) {
          if (contactInput) contactInput.focus();
        } else if (activeEl === contactInput) {
          if (actionBtns[0]) actionBtns[0].focus();
        } else if (actionBtns.includes(activeEl)) {
          if (nameInput) nameInput.focus();
        } else {
          if (nameInput) nameInput.focus();
        }
        if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
        return;
      }

      // FLECHA ARRIBA / W (solo cuando no escribe en input de texto)
      if (e.key === 'ArrowUp' || (!isInput && e.code === 'KeyW')) {
        e.preventDefault();
        if (!inputsEnabled) {
          const curIdx = actionBtns.indexOf(activeEl);
          const prevBtn = curIdx === -1 ? actionBtns[0] : actionBtns[(curIdx - 1 + actionBtns.length) % actionBtns.length];
          if (prevBtn) prevBtn.focus();
        } else if (activeEl === nameInput) {
          if (actionBtns[0]) actionBtns[0].focus();
        } else if (activeEl === contactInput) {
          if (nameInput) nameInput.focus();
        } else if (actionBtns.includes(activeEl)) {
          if (contactInput) contactInput.focus();
        } else {
          if (contactInput) contactInput.focus();
        }
        if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
        return;
      }

      // FLECHA DERECHA / D (solo cuando no está en input, alterna entre Cargar Puntos, Jugar de nuevo e Inicio)
      if (!isInput && (e.key === 'ArrowRight' || e.code === 'KeyD')) {
        e.preventDefault();
        const curIdx = actionBtns.indexOf(activeEl);
        const nextBtn = curIdx === -1 ? actionBtns[0] : actionBtns[(curIdx + 1) % actionBtns.length];
        if (nextBtn) nextBtn.focus();
        if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
        return;
      }

      // FLECHA IZQUIERDA / A (solo cuando no está en input, alterna entre Cargar Puntos, Jugar de nuevo e Inicio)
      if (!isInput && (e.key === 'ArrowLeft' || e.code === 'KeyA')) {
        e.preventDefault();
        const curIdx = actionBtns.indexOf(activeEl);
        const prevBtn = curIdx === -1 ? actionBtns[0] : actionBtns[(curIdx - 1 + actionBtns.length) % actionBtns.length];
        if (prevBtn) prevBtn.focus();
        if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
        return;
      }

      // ENTER
      if (e.key === 'Enter' || e.code === 'Enter') {
        if (inputsEnabled && activeEl === nameInput) {
          e.preventDefault();
          if (contactInput) contactInput.focus();
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.select) SFX.select();
          return;
        }
        if (inputsEnabled && activeEl === contactInput) {
          e.preventDefault();
          const nameVal = nameInput ? nameInput.value.trim() : '';
          const contactVal = contactInput ? contactInput.value.trim() : '';
          if (nameVal && contactVal) {
            if (btnSave && !btnSave.disabled) btnSave.click();
          } else if (!nameVal && nameInput) {
            nameInput.focus();
          } else if (btnSave && !btnSave.disabled) {
            btnSave.focus();
          }
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.select) SFX.select();
          return;
        }
        if (activeEl === btnReplay) {
          e.preventDefault();
          if (typeof score === 'number' && score > 0) {
            openReplayConfirmModal();
          } else {
            restartFullGame();
          }
          return;
        }
        if (activeEl === btnHome) {
          e.preventDefault();
          goToTitleScreen();
          return;
        }
        if (activeEl === btnSave && !btnSave.disabled) {
          return;
        }
        e.preventDefault();
        if (inputsEnabled && nameInput) nameInput.focus();
        else if (actionBtns[0]) actionBtns[0].focus();
        return;
      }
    }

    // Control por Teclado: Flechas, WASD, Enter, Espacio y Escape
    window.addEventListener('keydown', (e) => {
      // 1. Si hay uno o más modales abiertos, tomar siempre el superior
      const activeModals = document.querySelectorAll('.modal-overlay.active');
      const activeModal = activeModals.length ? activeModals[activeModals.length - 1] : null;
      if (activeModal) {
        if (activeModal.id === 'pauseModal') {
          const pauseBtns = [
            document.getElementById('btnResumeGame'),
            document.getElementById('btnPauseSaveScore'),
            document.getElementById('btnPauseHome')
          ].filter((el) => el && !el.disabled);
          if (performance.now() < pauseModalLockUntil) {
            if (['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Escape'].includes(e.key) || ['KeyW', 'KeyS', 'KeyP', 'Space', 'Enter', 'Escape'].includes(e.code)) {
              e.preventDefault();
            }
            return;
          }
          if (e.key === 'ArrowDown' || e.code === 'KeyS') {
            e.preventDefault();
            const idx = pauseBtns.indexOf(document.activeElement);
            const next = pauseBtns[(idx + 1 + pauseBtns.length) % pauseBtns.length];
            if (next) next.focus();
            if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
            return;
          }
          if (e.key === 'ArrowUp' || e.code === 'KeyW') {
            e.preventDefault();
            const idx = pauseBtns.indexOf(document.activeElement);
            const prev = pauseBtns[(idx <= 0 ? pauseBtns.length - 1 : idx - 1)];
            if (prev) prev.focus();
            if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
            return;
          }
          if (e.key === 'Enter' || e.code === 'Enter') {
            e.preventDefault();
            if (pauseBtns.includes(document.activeElement)) {
              document.activeElement.click();
            } else {
              resumeGame();
            }
            return;
          }
          if (e.key === 'Escape' || e.code === 'Escape' || e.code === 'KeyP') {
            e.preventDefault();
            resumeGame();
          }
          return;
        }
        if (activeModal.id === 'replayConfirmModal') {
          const warnBtns = [
            document.getElementById('btnCancelReplay'),
            document.getElementById('btnConfirmReplay')
          ].filter(Boolean);
          if (performance.now() < replayConfirmLockUntil) {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Escape'].includes(e.key)) {
              e.preventDefault();
            }
            return;
          }
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.code === 'KeyD' || e.code === 'KeyS') {
            e.preventDefault();
            const idx = warnBtns.indexOf(document.activeElement);
            const next = warnBtns[(idx + 1 + warnBtns.length) % warnBtns.length];
            if (next) next.focus();
            if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
            return;
          }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.code === 'KeyA' || e.code === 'KeyW') {
            e.preventDefault();
            const idx = warnBtns.indexOf(document.activeElement);
            const prev = warnBtns[(idx <= 0 ? warnBtns.length - 1 : idx - 1)];
            if (prev) prev.focus();
            if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
            return;
          }
          if (e.key === 'Enter' || e.code === 'Enter') {
            e.preventDefault();
            if (warnBtns.includes(document.activeElement)) {
              document.activeElement.click();
            } else if (warnBtns[0]) {
              warnBtns[0].focus();
            }
            return;
          }
          if (e.key === 'Escape' || e.code === 'Escape') {
            e.preventDefault();
            closeReplayConfirmModal();
          }
          return;
        }
        if (activeModal.id === 'registerModal') {
          handleRegisterModalKeys(e);
          return;
        }

        if (e.key === 'Escape' || e.code === 'Escape') {
          e.preventDefault();
          if (typeof window.cancelGamepadRemap === 'function' && window.cancelGamepadRemap()) {
            return;
          }
          activeModal.classList.remove('active');
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
          updateMenuSelection(currentTitleMenuIdx, false);
          return;
        }
        if ((e.key === 'Enter' || e.code === 'Enter') && document.activeElement && document.activeElement.tagName !== 'INPUT') {
          const closeBtn = activeModal.querySelector('#closeRankingBtn, #closeConfigBtn, #btnCloseQrModal, #closeAdminBtn');
          if (closeBtn) {
            e.preventDefault();
            closeBtn.click();
            return;
          }
        }
        return; // No procesar navegación del menú si hay un modal abierto
      }

      // 1.5 Si estamos jugando, ESC o P pausa la partida
      if (arcadeGameScreen && arcadeGameScreen.style.display !== 'none' && typeof gameState !== 'undefined' && gameState === 'PLAYING') {
        if (e.key === 'Escape' || e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          pauseGame();
          return;
        }
      }

      // 2. Si estamos en la pantalla de inicio (arcadeTitleScreen)
      if (arcadeTitleScreen && arcadeTitleScreen.style.display !== 'none') {
        // Flecha ABAJO / S
        if (e.key === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          if (currentTitleMenuIdx === 0) updateMenuSelection(1, true);
          else if (currentTitleMenuIdx === 1) updateMenuSelection(2, true);
          else if (currentTitleMenuIdx === 2) updateMenuSelection(3, true);
          else if (currentTitleMenuIdx >= 3) updateMenuSelection(0, true);
          return;
        }

        // Flecha ARRIBA / W
        if (e.key === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          if (currentTitleMenuIdx === 0) updateMenuSelection(3, true);
          else if (currentTitleMenuIdx === 1) updateMenuSelection(0, true);
          else if (currentTitleMenuIdx === 2) updateMenuSelection(1, true);
          else if (currentTitleMenuIdx >= 3) updateMenuSelection(2, true);
          return;
        }

        // Flecha DERECHA / D (salta a los botones rápidos superiores)
        if (e.key === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          if (currentTitleMenuIdx < 3) {
            updateMenuSelection(3, true); // Salta a Salón de la Fama
          } else {
            const nextIdx = currentTitleMenuIdx < titleMenuItems.length - 1 ? currentTitleMenuIdx + 1 : 3;
            updateMenuSelection(nextIdx, true);
          }
          return;
        }

        // Flecha IZQUIERDA / A (vuelve a la columna principal izquierda)
        if (e.key === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          if (currentTitleMenuIdx >= 3) {
            if (currentTitleMenuIdx === 3) updateMenuSelection(0, true);
            else updateMenuSelection(currentTitleMenuIdx - 1, true);
          } else {
            updateMenuSelection(0, true);
          }
          return;
        }

        // ENTER o BARRA ESPACIADORA (seleccionar / ver / entrar)
        if (e.key === 'Enter' || e.code === 'Enter' || e.key === ' ' || e.code === 'Space') {
          e.preventDefault();
          const item = titleMenuItems[currentTitleMenuIdx];
          if (item) {
            if (soundEnabled && typeof SFX !== 'undefined' && SFX.select) {
              SFX.select();
            }
            item.action();
          }
          return;
        }
      }
    });

    // CERRAR MODALES
    const closeRankingBtn = document.getElementById('closeRankingBtn');
    if (closeRankingBtn) {
      closeRankingBtn.addEventListener('click', () => {
        if (rankingModal) rankingModal.classList.remove('active');
      });
    }

    const closeConfigBtn = document.getElementById('closeConfigBtn');
    if (closeConfigBtn) {
      closeConfigBtn.addEventListener('click', () => {
        if (configModal) configModal.classList.remove('active');
      });
    }

    // SELECTOR DE NIVEL EN MODAL (APLICA PANTALLA COMPLETA A TODOS LOS NIVELES)
    document.querySelectorAll('.btnPlayLevel').forEach(btn => {
      btn.addEventListener('click', () => {
        const lvl = parseInt(btn.getAttribute('data-level'), 10) || 1;
        if (configModal) configModal.classList.remove('active');
        ensureFullscreen();
        startOfficialGame(lvl);
      });
    });

    // CERRAR MODALES AL HACER CLIC AFUERA
    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          if (modal.id === 'pauseModal') {
            if (performance.now() < pauseModalLockUntil) return;
            resumeGame();
          } else if (modal.id === 'replayConfirmModal') {
            if (performance.now() < replayConfirmLockUntil) return;
            closeReplayConfirmModal();
          } else if (modal.id === 'registerModal') {
            // No cerrar al tocar afuera para evitar que se olviden de cargar los puntos
            return;
          } else {
            modal.classList.remove('active');
          }
        }
      });
    });

    /**************************************************************
     * 9. GESTIÓN DE ORIENTACIÓN HORIZONTAL Y NOTIFICACIÓN MOBILE
     **************************************************************/
    const orientationOverlay = document.getElementById('orientationNoticeOverlay');
    const btnLockLandscape = document.getElementById('btnLockLandscape');
    const btnDismissOrientation = document.getElementById('btnDismissOrientation');
    const experienceToast = document.getElementById('arcadeExperienceToast');
    const btnCloseToast = document.getElementById('btnCloseToast');
    let toastTimeout = null;

    function showExperienceToast(msg, duration = 4800) {
      if (!experienceToast) return;
      if (toastTimeout) clearTimeout(toastTimeout);
      if (msg) {
        const textEl = experienceToast.querySelector('.toast-text');
        if (textEl) textEl.innerHTML = msg;
      }
      experienceToast.classList.add('show');
      toastTimeout = setTimeout(() => {
        experienceToast.classList.remove('show');
      }, duration);
    }

    if (btnCloseToast) {
      btnCloseToast.addEventListener('click', () => {
        if (experienceToast) experienceToast.classList.remove('show');
      });
    }

    async function attemptLockLandscape() {
      await ensureFullscreen();
    }

    if (btnLockLandscape) {
      btnLockLandscape.addEventListener('click', async () => {
        await attemptLockLandscape();
        document.body.classList.add('ignore-orientation');
        if (orientationOverlay) orientationOverlay.style.display = 'none';
        showExperienceToast('🎮 ¡Modo horizontal activado! Disfrutá de la mejor experiencia.', 4000);
      });
    }

    if (btnDismissOrientation) {
      btnDismissOrientation.addEventListener('click', () => {
        document.body.classList.add('ignore-orientation');
        if (orientationOverlay) orientationOverlay.style.display = 'none';
        showExperienceToast('💡 Recordá: En horizontal tenés una mejor experiencia de juego.', 4500);
      });
    }

    function checkDeviceOrientation() {
      const isPortrait = window.matchMedia('(orientation: portrait)').matches || (window.innerHeight > window.innerWidth);
      const isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth <= 1024);

      if (isMobile && isPortrait && !document.body.classList.contains('ignore-orientation')) {
        if (orientationOverlay) orientationOverlay.style.display = 'flex';
      } else {
        if (orientationOverlay) orientationOverlay.style.display = 'none';
      }
    }

    window.addEventListener('resize', checkDeviceOrientation);
    window.addEventListener('orientationchange', () => {
      setTimeout(checkDeviceOrientation, 250);
    });

    // Auto-notificación en móvil al cargar o girar a horizontal
    const isMobileDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth <= 1024);
    if (isMobileDevice) {
      setTimeout(() => {
        const isPortrait = window.matchMedia('(orientation: portrait)').matches || (window.innerHeight > window.innerWidth);
        if (!isPortrait) {
          showExperienceToast('📱 Para una mejor experiencia de juego, jugá en <strong>modo horizontal</strong>.', 5000);
        }
      }, 1400);
    }

    
    // ============================================================
    // CONTROLADOR DEL CARTEL QR IMPRIMIBLE Y DESCARGABLE (SOLO ADMIN)
    // ============================================================
    const qrModal = document.getElementById('qrModal');
    const adminQrBtn = document.getElementById('adminQrBtn');
    const btnCloseQrModal = document.getElementById('btnCloseQrModal');
    const btnPrintQrFlyer = document.getElementById('btnPrintQrFlyer');
    const btnDownloadQrFlyer = document.getElementById('btnDownloadQrFlyer');

    function openQrModal() {
      if (!window.MalvinasDB || !window.MalvinasDB.isAdminLoggedIn()) return;
      if (qrModal) qrModal.classList.add('active');
    }

    function loadImgForPoster(src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    async function downloadQrFlyerPng() {
      if (!window.MalvinasDB || !window.MalvinasDB.isAdminLoggedIn()) return;
      const origText = btnDownloadQrFlyer ? btnDownloadQrFlyer.textContent : '📥 Descargar Cartel (.PNG)';
      if (btnDownloadQrFlyer) {
        btnDownloadQrFlyer.disabled = true;
        btnDownloadQrFlyer.textContent = '⏳ Generando...';
      }
      try {
        const [qrImg, analiaImg, malviImg] = await Promise.all([
          loadImgForPoster('sprites/qr_juego.png'),
          loadImgForPoster('sprites/analia_victoria.png'),
          loadImgForPoster('sprites/malvi_dibujo.png')
        ]);

        const W = 900;
        const H = 1140;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');

        // Fondo oscuro arcade
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, '#14092e');
        bgGrad.addColorStop(1, '#070312');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Marco neón exterior
        drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 30);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 6;
        ctx.stroke();

        // Marca superior
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f472b6';
        ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
        ctx.fillText('HELADERÍA LAS MALVINAS', W / 2, 102);

        // Título principal
        ctx.fillStyle = '#facc15';
        ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
        ctx.fillText('¡JUGÁ MIENTRAS', W / 2, 168);
        ctx.fillText('DISFRUTÁS TU HELADO!', W / 2, 222);

        // Subtítulo
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 23px "Segoe UI", Arial, sans-serif';
        ctx.fillText('Escaneá con la cámara de tu celular, jugá y cargá tus puntos semanales:', W / 2, 272);

        // Tarjeta blanca del QR
        const qrBoxSize = 400;
        const qrBoxX = (W - qrBoxSize) / 2;
        const qrBoxY = 308;
        drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize + 54, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        if (qrImg) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(qrImg, qrBoxX + 24, qrBoxY + 22, qrBoxSize - 48, qrBoxSize - 48);
          ctx.imageSmoothingEnabled = true;
        }

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif';
        ctx.fillText('ESCANEÁ CON LA CÁMARA', W / 2, qrBoxY + qrBoxSize + 30);

        // Personajes a los lados del QR
        if (analiaImg) {
          const ah = 270;
          const aw = ah * (analiaImg.width / analiaImg.height);
          ctx.drawImage(analiaImg, 54, qrBoxY + 135, aw, ah);
        }
        if (malviImg) {
          const mh = 185;
          const mw = mh * (malviImg.width / malviImg.height);
          ctx.drawImage(malviImg, W - mw - 54, qrBoxY + 185, mw, mh);
        }

        // Pasos / Premios
        const steps = [
          { tag: 'PASO 1', text: 'Jugá gratis online desde tu celular', vip: false },
          { tag: 'PASO 2', text: 'Cargá tus puntos en el ranking semanal', vip: false },
          { tag: 'PREMIO', text: '¡Ganá increíbles premios solo por jugar!', vip: true }
        ];
        let stepY = 796;
        steps.forEach((s) => {
          drawRoundedRect(ctx, 84, stepY, W - 168, 62, 14);
          ctx.fillStyle = s.vip ? 'rgba(236, 72, 153, 0.28)' : 'rgba(255, 255, 255, 0.08)';
          ctx.fill();
          ctx.strokeStyle = s.vip ? '#f472b6' : 'rgba(255, 255, 255, 0.2)';
          ctx.lineWidth = s.vip ? 3 : 1.5;
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.fillStyle = s.vip ? '#facc15' : '#67e8f9';
          ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
          ctx.fillText(s.tag, 114, stepY + 39);

          ctx.textAlign = 'right';
          ctx.fillStyle = s.vip ? '#fde047' : '#f8fafc';
          ctx.font = (s.vip ? 'bold ' : '600 ') + '22px "Segoe UI", Arial, sans-serif';
          ctx.fillText(s.text, W - 114, stepY + 39);

          stepY += 76;
        });

        // URL y pie
        ctx.textAlign = 'center';
        ctx.fillStyle = '#67e8f9';
        ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
        ctx.fillText('lasmalvinasarcade.web.app', W / 2, 1052);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
        ctx.fillText('Heladería Las Malvinas — La Rioja, Argentina  •  100% GRATIS • SIN DESCARGAS', W / 2, 1088);

        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = 'cartel_mesas_las_malvinas.png';
        link.click();
      } catch (err) {
        console.error('[QR] Error al generar cartel PNG:', err);
        alert('No se pudo generar la imagen del cartel. Probá con "Solo QR (.PNG)" o "Imprimir".');
      } finally {
        if (btnDownloadQrFlyer) {
          btnDownloadQrFlyer.disabled = false;
          btnDownloadQrFlyer.textContent = origText;
        }
      }
    }

    if (adminQrBtn) adminQrBtn.addEventListener('click', openQrModal);
    if (btnDownloadQrFlyer) btnDownloadQrFlyer.addEventListener('click', downloadQrFlyerPng);
    if (btnCloseQrModal) {
      btnCloseQrModal.addEventListener('click', () => {
        if (qrModal) qrModal.classList.remove('active');
      });
    }
    if (btnPrintQrFlyer) {
      btnPrintQrFlyer.addEventListener('click', () => {
        window.print();
      });
    }

    // ============================================================
    // PWA: REGISTRO DE SERVICE WORKER E INSTALACIÓN COMO APP MÓVIL
    // ============================================================
    (function initPwaInstall() {
      if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('./sw.js').catch((err) => {
            console.warn('[PWA] No se pudo registrar Service Worker:', err);
          });
        });
      }

      const quickInstallBtn = document.getElementById('quickInstallBtn');
      const pwaBanner = document.getElementById('pwaInstallBanner');
      const btnPwaInstallNow = document.getElementById('btnPwaInstallNow');
      const btnPwaInstallClose = document.getElementById('btnPwaInstallClose');
      const iosInstallModal = document.getElementById('iosInstallModal');
      const btnCloseIosInstall = document.getElementById('btnCloseIosInstall');

      const DISMISS_KEY = 'malvinas_pwa_dismissed_v1';
      let deferredInstallPrompt = null;

      function isAlreadyInstalled() {
        return (
          window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches ||
          window.navigator.standalone === true
        );
      }

      const ua = navigator.userAgent || '';
      const isIosDevice = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isMobilePwa = isIosDevice || /Android/i.test(ua) || (window.innerWidth <= 1024 && ('ontouchstart' in window || navigator.maxTouchPoints > 0));

      function hideInstallUi() {
        if (quickInstallBtn) quickInstallBtn.style.display = 'none';
        if (pwaBanner) pwaBanner.classList.remove('visible');
      }

      function showInstallUi() {
        if (isAlreadyInstalled()) {
          hideInstallUi();
          return;
        }
        if (quickInstallBtn) quickInstallBtn.style.display = 'flex';
        let dismissed = false;
        try {
          dismissed = localStorage.getItem(DISMISS_KEY) === '1';
        } catch (e) {}
        if (pwaBanner && isMobilePwa && !dismissed) {
          setTimeout(() => {
            if (!isAlreadyInstalled() && arcadeTitleScreen && arcadeTitleScreen.style.display !== 'none') {
              pwaBanner.classList.add('visible');
            }
          }, 1800);
        }
      }

      async function triggerInstall() {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          try {
            const choice = await deferredInstallPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
              hideInstallUi();
            }
          } catch (e) {}
          deferredInstallPrompt = null;
          return;
        }
        if (isIosDevice && iosInstallModal) {
          if (pwaBanner) pwaBanner.classList.remove('visible');
          iosInstallModal.classList.add('active');
        }
      }

      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        showInstallUi();
      });

      window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        hideInstallUi();
        if (typeof showExperienceToast === 'function') {
          showExperienceToast('✅ ¡Malvinas Arcade se guardó en tu celular!', 4200);
        }
      });

      if (quickInstallBtn) quickInstallBtn.addEventListener('click', triggerInstall);
      if (btnPwaInstallNow) btnPwaInstallNow.addEventListener('click', triggerInstall);
      if (btnPwaInstallClose) {
        btnPwaInstallClose.addEventListener('click', () => {
          if (pwaBanner) pwaBanner.classList.remove('visible');
          try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
        });
      }
      if (btnCloseIosInstall) {
        btnCloseIosInstall.addEventListener('click', () => {
          if (iosInstallModal) iosInstallModal.classList.remove('active');
        });
      }

      // En iPhone/iPad Safari no existe beforeinstallprompt: mostrar botón y aviso directo
      if (isIosDevice && !isAlreadyInstalled()) {
        showInstallUi();
      }
    })();

    // ============================================================
    // 10. SOPORTE COMPLETO DE JOYSTICK / GAMEPAD (HTML5 GAMEPAD API)
    // Compatible con Xbox, PlayStation, Switch, Bluetooth, USB Genéricos
    // (DirectInput / PS2-USB) y Palancas Arcade (Zero-Delay / DragonRise)
    // ============================================================
    (function initGamepadSupport() {
      const GP_STORAGE_KEY = 'malvinas_gamepad_map_v1';
      const AXIS_DEADZONE = 0.28;
      const AXIS_MENU_THRESHOLD = 0.48;
      const AXIS_JUMP_THRESHOLD = 0.72;
      const BTN_THRESHOLD = 0.35;

      let customMap = { jump: null, shoot: null, pause: null };
      try {
        const saved = JSON.parse(localStorage.getItem(GP_STORAGE_KEY) || 'null');
        if (saved && typeof saved === 'object') {
          ['jump', 'shoot', 'pause'].forEach((k) => {
            if (typeof saved[k] === 'number' && Number.isInteger(saved[k]) && saved[k] >= 0) {
              customMap[k] = saved[k];
            }
          });
        }
      } catch (e) {}

      function saveCustomMap() {
        try {
          localStorage.setItem(GP_STORAGE_KEY, JSON.stringify(customMap));
        } catch (e) {}
      }

      const gpMetaByKey = new Map();
      let knownGamepadKeys = new Set();
      let capturingAction = null;
      let captureInitialPressed = new Set();
      let menuActionCooldownUntil = 0;
      let lastPressedBtnLabel = '';

      const prevGp = {
        left: false,
        right: false,
        up: false,
        down: false,
        jump: false,
        shoot: false,
        pause: false,
        confirm: false,
        back: false
      };

      const navRepeat = { dir: null, nextAt: 0 };

      // Elementos de UI de Joystick
      const quickGamepadBadge = document.getElementById('quickGamepadBadge');
      const gpStatusDot = document.getElementById('gpStatusDot');
      const gpStatusText = document.getElementById('gpStatusText');
      const gpLastInputEl = document.getElementById('gpLastInput');
      const gpTestEls = {
        left: document.getElementById('gpTestLeft'),
        right: document.getElementById('gpTestRight'),
        jump: document.getElementById('gpTestJump'),
        shoot: document.getElementById('gpTestShoot'),
        pause: document.getElementById('gpTestPause')
      };
      const gpBindLabels = {
        jump: document.getElementById('gpBindJumpLabel'),
        shoot: document.getElementById('gpBindShootLabel'),
        pause: document.getElementById('gpBindPauseLabel')
      };
      const gpRemapBtns = {
        jump: document.getElementById('btnRemapJump'),
        shoot: document.getElementById('btnRemapShoot'),
        pause: document.getElementById('btnRemapPause')
      };
      const gamepadConfigCard = document.getElementById('gamepadConfigCard');
      const btnToggleGamepadPanel = document.getElementById('btnToggleGamepadPanel');
      const btnResetGamepadMap = document.getElementById('btnResetGamepadMap');

      function setGamepadPanelExpanded(expanded) {
        const isOpen = Boolean(expanded);
        if (gamepadConfigCard) gamepadConfigCard.classList.toggle('expanded', isOpen);
        if (btnToggleGamepadPanel) btnToggleGamepadPanel.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (!isOpen) cancelGamepadRemap();
      }

      if (btnToggleGamepadPanel) {
        btnToggleGamepadPanel.addEventListener('click', () => {
          const next = !(gamepadConfigCard && gamepadConfigCard.classList.contains('expanded'));
          setGamepadPanelExpanded(next);
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
          if (next) updateGamepadUi(getConnectedGamepads(), null);
        });
      }

      function isBtnPressed(btn) {
        if (!btn) return false;
        if (typeof btn === 'object') {
          return Boolean(btn.pressed) || (typeof btn.value === 'number' && btn.value > BTN_THRESHOLD);
        }
        return btn > BTN_THRESHOLD;
      }

      function getConnectedGamepads() {
        const fn = navigator.getGamepads || navigator.webkitGetGamepads;
        if (!fn) return [];
        try {
          const list = fn.call(navigator);
          if (!list) return [];
          const active = [];
          for (let i = 0; i < list.length; i++) {
            const g = list[i];
            if (g && g.connected !== false) active.push(g);
          }
          return active;
        } catch (e) {
          return [];
        }
      }

      function formatGamepadName(rawId) {
        if (!rawId) return 'Joystick USB / Bluetooth';
        const clean = String(rawId)
          .replace(/\s*\(STANDARD GAMEPAD.*?\)/gi, '')
          .replace(/\s*\(Vendor:\s*[0-9a-f]+\s+Product:\s*[0-9a-f]+\)/gi, '')
          .trim();
        return clean.length > 42 ? clean.slice(0, 39) + '...' : (clean || 'Joystick Conectado');
      }

      function formatBtnIndex(idx, isStandard) {
        if (idx === null || idx === undefined) return 'Auto';
        if (isStandard) {
          const stdNames = {
            0: 'A / ✕ (B0)',
            1: 'B / ○ (B1)',
            2: 'X / □ (B2)',
            3: 'Y / △ (B3)',
            4: 'LB / L1 (B4)',
            5: 'RB / R1 (B5)',
            6: 'LT / L2 (B6)',
            7: 'RT / R2 (B7)',
            8: 'Select / Back (B8)',
            9: 'Start / Options (B9)'
          };
          if (stdNames[idx]) return stdNames[idx];
        }
        return `Botón ${idx + 1} (B${idx})`;
      }

      function updateGamepadUi(gamepads, liveState) {
        const hasGp = gamepads.length > 0;
        const primary = hasGp ? gamepads[0] : null;
        const isStandard = Boolean(primary && primary.mapping === 'standard');

        if (quickGamepadBadge) {
          quickGamepadBadge.style.display = hasGp ? 'flex' : 'none';
          if (hasGp) {
            quickGamepadBadge.title = `Joystick conectado: ${formatGamepadName(primary.id)}`;
          }
        }

        if (gpStatusDot) {
          gpStatusDot.classList.toggle('connected', hasGp);
        }
        if (gpStatusText) {
          if (hasGp) {
            const extra = gamepads.length > 1 ? ` (+${gamepads.length - 1})` : '';
            gpStatusText.textContent = `Conectado: ${formatGamepadName(primary.id)}${extra}`;
          } else {
            gpStatusText.textContent = 'Sin detectar — Conectalo y presioná cualquier botón';
          }
        }

        if (gpLastInputEl) {
          if (capturingAction) {
            const labels = { jump: 'SALTAR', shoot: 'DISPARAR', pause: 'PAUSA' };
            gpLastInputEl.textContent = `⏳ Presioná un botón del joystick para "${labels[capturingAction]}" (ESC para cancelar)`;
            gpLastInputEl.classList.add('capturing');
          } else {
            gpLastInputEl.classList.remove('capturing');
            gpLastInputEl.textContent = hasGp
              ? (lastPressedBtnLabel || '🎮 Mové la palanca o tocá un botón para probarlo aquí')
              : '💡 Tip: Si Windows reconoce el joystick, tocá un botón con esta ventana activa.';
          }
        }

        if (liveState) {
          Object.keys(gpTestEls).forEach((k) => {
            if (gpTestEls[k]) gpTestEls[k].classList.toggle('active', Boolean(liveState[k]));
          });
        }

        ['jump', 'shoot', 'pause'].forEach((action) => {
          const lbl = gpBindLabels[action];
          const btn = gpRemapBtns[action];
          if (lbl) {
            lbl.textContent = customMap[action] !== null
              ? formatBtnIndex(customMap[action], isStandard)
              : 'Automático';
          }
          if (btn) {
            const isCap = capturingAction === action;
            btn.textContent = isCap ? '⏳ Tocá botón...' : 'Cambiar';
            btn.classList.toggle('btn-yellow', isCap);
          }
        });
      }

      function cancelGamepadRemap() {
        if (!capturingAction) return false;
        capturingAction = null;
        captureInitialPressed.clear();
        updateGamepadUi(getConnectedGamepads(), null);
        return true;
      }
      window.cancelGamepadRemap = cancelGamepadRemap;

      function startCaptureFor(action) {
        if (capturingAction === action) {
          cancelGamepadRemap();
          return;
        }
        const gamepads = getConnectedGamepads();
        if (gamepads.length === 0) {
          if (typeof showExperienceToast === 'function') {
            showExperienceToast('🎮 Conectá tu joystick y presioná cualquier botón primero para detectarlo.', 3800);
          }
          return;
        }
        capturingAction = action;
        captureInitialPressed.clear();
        gamepads.forEach((gp) => {
          for (let i = 0; i < gp.buttons.length; i++) {
            if (isBtnPressed(gp.buttons[i])) {
              captureInitialPressed.add(`${gp.index}:${i}`);
            }
          }
        });
        updateGamepadUi(gamepads, null);
      }

      ['jump', 'shoot', 'pause'].forEach((action) => {
        const btn = gpRemapBtns[action];
        if (btn) {
          btn.addEventListener('click', () => startCaptureFor(action));
        }
      });

      if (quickGamepadBadge) {
        quickGamepadBadge.addEventListener('click', () => {
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
          setGamepadPanelExpanded(true);
          if (configModal) configModal.classList.add('active');
          updateGamepadUi(getConnectedGamepads(), null);
        });
      }

      if (btnResetGamepadMap) {
        btnResetGamepadMap.addEventListener('click', () => {
          customMap = { jump: null, shoot: null, pause: null };
          saveCustomMap();
          cancelGamepadRemap();
          if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
          if (typeof showExperienceToast === 'function') {
            showExperienceToast('🔄 Controles del joystick restaurados a automático.', 3000);
          }
          updateGamepadUi(getConnectedGamepads(), null);
        });
      }

      function getOrCreateMeta(gp) {
        const key = `${gp.index}:${gp.id}`;
        let meta = gpMetaByKey.get(key);
        if (!meta) {
          const isStd = gp.mapping === 'standard';
          const axes = gp.axes || [];
          const hasPovHat = !isStd && axes.length >= 10 && (axes[9] > 1.2 || axes[9] < -1.2);
          const hasHat67 = !isStd && axes.length >= 8 && axes.length < 10 &&
            Math.abs(axes[6] || 0) < 0.15 && Math.abs(axes[7] || 0) < 0.15;
          meta = { hasPovHat, hasHat67 };
          gpMetaByKey.set(key, meta);
        } else if (gp.mapping !== 'standard' && gp.axes && gp.axes.length >= 10) {
          if (gp.axes[9] > 1.2 || gp.axes[9] < -1.2) {
            meta.hasPovHat = true;
          }
        }
        return meta;
      }

      function readSingleGamepad(gp) {
        const meta = getOrCreateMeta(gp);
        const axes = gp.axes || [];
        const buttons = gp.buttons || [];
        const isStd = gp.mapping === 'standard';

        const ax0 = typeof axes[0] === 'number' ? axes[0] : 0;
        const ax1 = typeof axes[1] === 'number' ? axes[1] : 0;

        let left = ax0 < -AXIS_DEADZONE;
        let right = ax0 > AXIS_DEADZONE;
        let upMenu = ax1 < -AXIS_MENU_THRESHOLD;
        let downMenu = ax1 > AXIS_MENU_THRESHOLD;
        let upJump = ax1 < -AXIS_JUMP_THRESHOLD;

        // D-Pad estándar (botones 12-15)
        if (buttons.length > 15) {
          if (isBtnPressed(buttons[12])) { upMenu = true; upJump = true; }
          if (isBtnPressed(buttons[13])) { downMenu = true; }
          if (isBtnPressed(buttons[14])) { left = true; }
          if (isBtnPressed(buttons[15])) { right = true; }
        }

        // D-Pad POV Hat en DirectInput Windows (axes[9]) para joysticks genéricos / PS2-USB
        if (meta.hasPovHat && axes.length >= 10) {
          const hat = axes[9];
          if (typeof hat === 'number' && hat >= -1.05 && hat <= 1.05) {
            const oct = Math.round(((hat + 1) / 2) * 7);
            const expected = -1 + oct * (2 / 7);
            if (Math.abs(hat - expected) < 0.06) {
              if (oct === 7 || oct === 0 || oct === 1) { upMenu = true; upJump = true; }
              if (oct === 1 || oct === 2 || oct === 3) { right = true; }
              if (oct === 3 || oct === 4 || oct === 5) { downMenu = true; }
              if (oct === 5 || oct === 6 || oct === 7) { left = true; }
            }
          }
        }

        // D-Pad alternativo en ejes 6/7 (algunos adaptadores HID)
        if (meta.hasHat67 && axes.length >= 8) {
          if (axes[6] < -0.5) left = true;
          if (axes[6] > 0.5) right = true;
          if (axes[7] < -0.5) { upMenu = true; upJump = true; }
          if (axes[7] > 0.5) downMenu = true;
        }

        const reserved = new Set(
          [customMap.jump, customMap.shoot, customMap.pause].filter((v) => v !== null)
        );

        const defaultJumpBtns = isStd ? [0] : [2, 0];
        const defaultShootBtns = isStd ? [2, 1, 3, 4, 5, 6, 7] : [3, 1, 4, 5, 6, 7];
        const defaultPauseBtns = [9, 8];

        const jumpBtns = customMap.jump !== null
          ? [customMap.jump]
          : defaultJumpBtns.filter((idx) => !reserved.has(idx));
        const shootBtns = customMap.shoot !== null
          ? [customMap.shoot]
          : defaultShootBtns.filter((idx) => !reserved.has(idx));
        const pauseBtns = customMap.pause !== null
          ? [customMap.pause]
          : defaultPauseBtns.filter((idx) => !reserved.has(idx));

        const anyPressed = (indices) => indices.some((idx) => idx < buttons.length && isBtnPressed(buttons[idx]));

        const jumpBtnPressed = anyPressed(jumpBtns);
        const shootPressed = anyPressed(shootBtns);
        const pausePressed = anyPressed(pauseBtns);

        const confirmBtns = isStd ? [0, 9] : [2, 0, 9];
        if (customMap.jump !== null && !confirmBtns.includes(customMap.jump)) {
          confirmBtns.push(customMap.jump);
        }
        const backBtns = isStd ? [1] : [1, 8];

        const confirmPressed = anyPressed(confirmBtns);
        const backPressed = anyPressed(backBtns);

        // Registrar último botón presionado para el tester visual
        for (let i = 0; i < buttons.length; i++) {
          if (isBtnPressed(buttons[i])) {
            lastPressedBtnLabel = `🔘 Detectado: ${formatBtnIndex(i, isStd)}`;
            break;
          }
        }

        return {
          left,
          right,
          up: upMenu,
          down: downMenu,
          jump: jumpBtnPressed || upJump,
          shoot: shootPressed,
          pause: pausePressed,
          confirm: confirmPressed,
          back: backPressed
        };
      }

      function clearGamepadMovement() {
        if (gamepadState.left || gamepadState.right || gamepadState.jump || gamepadState.shoot) {
          gamepadState.left = false;
          gamepadState.right = false;
          gamepadState.jump = false;
          gamepadState.shoot = false;
          syncCombinedKeys();
        }
      }

      function getNavPulse(dir, isHeld, now) {
        if (!isHeld) {
          if (navRepeat.dir === dir) {
            navRepeat.dir = null;
            navRepeat.nextAt = 0;
          }
          return false;
        }
        if (!prevGp[dir]) {
          navRepeat.dir = dir;
          navRepeat.nextAt = now + 380;
          return true;
        }
        if (navRepeat.dir === dir && now >= navRepeat.nextAt) {
          navRepeat.nextAt = now + 180;
          return true;
        }
        return false;
      }

      function cycleFocus(elements, delta) {
        const list = elements.filter((el) => el && !el.disabled && el.offsetParent !== null);
        if (!list.length) return;
        const idx = list.indexOf(document.activeElement);
        let nextIdx;
        if (idx === -1) {
          nextIdx = delta >= 0 ? 0 : list.length - 1;
        } else {
          nextIdx = (idx + delta + list.length) % list.length;
        }
        list[nextIdx].focus();
        if (soundEnabled && typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
      }

      function syncPrevState(s) {
        prevGp.left = s.left;
        prevGp.right = s.right;
        prevGp.up = s.up;
        prevGp.down = s.down;
        prevGp.jump = s.jump;
        prevGp.shoot = s.shoot;
        prevGp.pause = s.pause;
        prevGp.confirm = s.confirm;
        prevGp.back = s.back;
      }

      function notifyConnectionChanges(gamepads) {
        const currentKeys = new Set(gamepads.map((g) => `${g.index}:${g.id}`));
        let changed = false;
        for (const k of currentKeys) {
          if (!knownGamepadKeys.has(k)) {
            changed = true;
            const gp = gamepads.find((g) => `${g.index}:${g.id}` === k);
            if (typeof showExperienceToast === 'function') {
              showExperienceToast(`🎮 ¡Joystick conectado! (${formatGamepadName(gp && gp.id)})`, 3800);
            }
          }
        }
        for (const k of knownGamepadKeys) {
          if (!currentKeys.has(k)) {
            changed = true;
            gpMetaByKey.delete(k);
          }
        }
        if (changed) {
          knownGamepadKeys = currentKeys;
          updateGamepadUi(gamepads, null);
        }
      }

      window.addEventListener('gamepadconnected', (e) => {
        const gamepads = getConnectedGamepads();
        notifyConnectionChanges(gamepads);
        if (e && e.gamepad) {
          getOrCreateMeta(e.gamepad);
          updateGamepadUi(gamepads, null);
        }
      });

      window.addEventListener('gamepaddisconnected', () => {
        const gamepads = getConnectedGamepads();
        notifyConnectionChanges(gamepads);
        if (gamepads.length === 0) {
          clearGamepadMovement();
          cancelGamepadRemap();
          lastPressedBtnLabel = '';
          if (typeof showExperienceToast === 'function') {
            showExperienceToast('🎮 Joystick desconectado.', 2800);
          }
        }
        updateGamepadUi(gamepads, null);
      });

      function pollGamepads(now = performance.now()) {
        const gamepads = getConnectedGamepads();
        notifyConnectionChanges(gamepads);

        if (gamepads.length === 0) {
          clearGamepadMovement();
          return;
        }

        // Si el usuario cerró configModal mientras estaba en modo remap, cancelar captura
        if (capturingAction && (!configModal || !configModal.classList.contains('active'))) {
          cancelGamepadRemap();
        }

        // Modo captura de botón para remapeo personalizado
        if (capturingAction) {
          clearGamepadMovement();
          for (const gp of gamepads) {
            for (let i = 0; i < gp.buttons.length; i++) {
              const key = `${gp.index}:${i}`;
              const pressed = isBtnPressed(gp.buttons[i]);
              if (!pressed) {
                captureInitialPressed.delete(key);
              } else if (!captureInitialPressed.has(key)) {
                customMap[capturingAction] = i;
                saveCustomMap();
                const actionNames = { jump: 'Saltar', shoot: 'Disparar', pause: 'Pausa' };
                lastPressedBtnLabel = `✅ ${actionNames[capturingAction]} asignado a ${formatBtnIndex(i, gp.mapping === 'standard')}`;
                capturingAction = null;
                captureInitialPressed.clear();
                menuActionCooldownUntil = now + 320;
                if (soundEnabled && typeof SFX !== 'undefined' && SFX.select) SFX.select();
                updateGamepadUi(gamepads, null);
                return;
              }
            }
          }
          return;
        }

        // Combinar todos los joysticks conectados (evita bloqueos si el slot 0 es un mando virtual)
        const state = {
          left: false,
          right: false,
          up: false,
          down: false,
          jump: false,
          shoot: false,
          pause: false,
          confirm: false,
          back: false
        };

        for (const gp of gamepads) {
          const s = readSingleGamepad(gp);
          if (s.left) state.left = true;
          if (s.right) state.right = true;
          if (s.up) state.up = true;
          if (s.down) state.down = true;
          if (s.jump) state.jump = true;
          if (s.shoot) state.shoot = true;
          if (s.pause) state.pause = true;
          if (s.confirm) state.confirm = true;
          if (s.back) state.back = true;
        }

        // Actualizar tester visual en vivo si está abierto el modal de Opciones
        if (configModal && configModal.classList.contains('active')) {
          updateGamepadUi(gamepads, state);
        }

        const confirmEdge = state.confirm && !prevGp.confirm && now >= menuActionCooldownUntil;
        const backEdge = state.back && !prevGp.back && now >= menuActionCooldownUntil;
        const pauseEdge = state.pause && !prevGp.pause && now >= menuActionCooldownUntil;
        const shootEdge = state.shoot && !prevGp.shoot;

        const upPulse = getNavPulse('up', state.up, now);
        const downPulse = getNavPulse('down', state.down, now);
        const leftPulse = getNavPulse('left', state.left, now);
        const rightPulse = getNavPulse('right', state.right, now);

        // 1. Aviso de orientación en celular con mando Bluetooth
        if (orientationOverlay && orientationOverlay.style.display === 'flex') {
          clearGamepadMovement();
          if (confirmEdge || backEdge) {
            menuActionCooldownUntil = now + 260;
            if (btnDismissOrientation) btnDismissOrientation.click();
          }
          syncPrevState(state);
          return;
        }

        // 2. Modales activos (Pausa, Opciones, Ranking, Fin de Partida, etc.)
        const activeModals = document.querySelectorAll('.modal-overlay.active');
        const activeModal = activeModals.length ? activeModals[activeModals.length - 1] : null;
        if (activeModal) {
          clearGamepadMovement();

          if (activeModal.id === 'pauseModal') {
            const pauseBtns = [
              document.getElementById('btnResumeGame'),
              document.getElementById('btnPauseSaveScore'),
              document.getElementById('btnPauseHome')
            ].filter((el) => el && !el.disabled);
            if (performance.now() < pauseModalLockUntil) {
              syncPrevState(state);
              return;
            }
            if (pauseEdge || backEdge) {
              menuActionCooldownUntil = now + 260;
              resumeGame();
            } else if (downPulse) {
              cycleFocus(pauseBtns, 1);
            } else if (upPulse) {
              cycleFocus(pauseBtns, -1);
            } else if (confirmEdge) {
              menuActionCooldownUntil = now + 260;
              if (pauseBtns.includes(document.activeElement)) {
                document.activeElement.click();
              } else {
                resumeGame();
              }
            }
            syncPrevState(state);
            return;
          }

          if (activeModal.id === 'configModal') {
            const cfgBtns = Array.from(activeModal.querySelectorAll('button')).filter((b) => b.offsetParent !== null && !b.disabled);
            if (backEdge || pauseEdge) {
              menuActionCooldownUntil = now + 260;
              activeModal.classList.remove('active');
              if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
              updateMenuSelection(currentTitleMenuIdx, false);
            } else if (downPulse || rightPulse) {
              cycleFocus(cfgBtns, 1);
            } else if (upPulse || leftPulse) {
              cycleFocus(cfgBtns, -1);
            } else if (confirmEdge) {
              menuActionCooldownUntil = now + 260;
              if (cfgBtns.includes(document.activeElement)) {
                document.activeElement.click();
              } else if (closeConfigBtn) {
                closeConfigBtn.click();
              }
            }
            syncPrevState(state);
            return;
          }

          if (activeModal.id === 'replayConfirmModal') {
            const warnBtns = [
              document.getElementById('btnCancelReplay'),
              document.getElementById('btnConfirmReplay')
            ];
            if (performance.now() < replayConfirmLockUntil) {
              syncPrevState(state);
              return;
            }
            if (rightPulse || downPulse) {
              cycleFocus(warnBtns, 1);
            } else if (leftPulse || upPulse) {
              cycleFocus(warnBtns, -1);
            } else if (backEdge || pauseEdge) {
              menuActionCooldownUntil = now + 260;
              closeReplayConfirmModal();
            } else if (confirmEdge) {
              menuActionCooldownUntil = now + 280;
              if (warnBtns.includes(document.activeElement)) {
                document.activeElement.click();
              } else if (warnBtns[0]) {
                warnBtns[0].focus();
              }
            }
            syncPrevState(state);
            return;
          }

          if (activeModal.id === 'registerModal') {
            const regBtns = [
              document.getElementById('btnSaveScore'),
              document.getElementById('btnPlayAgain'),
              document.getElementById('btnEndHome')
            ].filter((el) => el && !el.disabled && el.style.display !== 'none');
            if (performance.now() < registerModalLockUntil) {
              syncPrevState(state);
              return;
            }
            // No cerrar ni reiniciar con backEdge/pauseEdge: evita saltear la carga de puntos al apretar rápido
            if (rightPulse || downPulse) {
              cycleFocus(regBtns, 1);
            } else if (leftPulse || upPulse) {
              cycleFocus(regBtns, -1);
            } else if (confirmEdge) {
              menuActionCooldownUntil = now + 280;
              if (regBtns.includes(document.activeElement)) {
                document.activeElement.click();
              }
            }
            syncPrevState(state);
            return;
          }

          // Otros modales (Ranking, QR, iOS, Admin)
          if (backEdge || pauseEdge) {
            menuActionCooldownUntil = now + 260;
            activeModal.classList.remove('active');
            if (soundEnabled && typeof SFX !== 'undefined' && SFX.blip) SFX.blip();
            updateMenuSelection(currentTitleMenuIdx, false);
          } else if (confirmEdge) {
            menuActionCooldownUntil = now + 260;
            const closeBtn = activeModal.querySelector('#closeRankingBtn, #closeConfigBtn, #btnCloseQrModal, #closeAdminBtn, #btnCloseIosInstall');
            if (closeBtn) closeBtn.click();
          }
          syncPrevState(state);
          return;
        }

        // 3. Jugando (Gameplay en vivo)
        if (arcadeGameScreen && arcadeGameScreen.style.display !== 'none' && typeof gameState !== 'undefined' && gameState === 'PLAYING') {
          if (pauseEdge) {
            menuActionCooldownUntil = now + 260;
            pauseGame();
            syncPrevState(state);
            return;
          }

          gamepadState.left = state.left;
          gamepadState.right = state.right;
          gamepadState.jump = state.jump;
          gamepadState.shoot = state.shoot;
          syncCombinedKeys();

          if (shootEdge) {
            shootIceBall();
          }

          syncPrevState(state);
          return;
        }

        // 4. Pantalla de Inicio (Navegación Arcade con Joystick)
        clearGamepadMovement();
        if (arcadeTitleScreen && arcadeTitleScreen.style.display !== 'none') {
          if (downPulse) {
            if (currentTitleMenuIdx === 0) updateMenuSelection(1, true);
            else if (currentTitleMenuIdx === 1) updateMenuSelection(2, true);
            else if (currentTitleMenuIdx === 2) updateMenuSelection(3, true);
            else if (currentTitleMenuIdx >= 3) updateMenuSelection(0, true);
          } else if (upPulse) {
            if (currentTitleMenuIdx === 0) updateMenuSelection(3, true);
            else if (currentTitleMenuIdx === 1) updateMenuSelection(0, true);
            else if (currentTitleMenuIdx === 2) updateMenuSelection(1, true);
            else if (currentTitleMenuIdx >= 3) updateMenuSelection(2, true);
          } else if (rightPulse) {
            if (currentTitleMenuIdx < 3) {
              updateMenuSelection(3, true);
            } else {
              const nextIdx = currentTitleMenuIdx < titleMenuItems.length - 1 ? currentTitleMenuIdx + 1 : 3;
              updateMenuSelection(nextIdx, true);
            }
          } else if (leftPulse) {
            if (currentTitleMenuIdx >= 3) {
              if (currentTitleMenuIdx === 3) updateMenuSelection(0, true);
              else updateMenuSelection(currentTitleMenuIdx - 1, true);
            } else {
              updateMenuSelection(0, true);
            }
          } else if (confirmEdge) {
            menuActionCooldownUntil = now + 280;
            const item = titleMenuItems[currentTitleMenuIdx];
            if (item) {
              if (soundEnabled && typeof SFX !== 'undefined' && SFX.select) SFX.select();
              item.action();
            }
          }
        }

        syncPrevState(state);
      }

      window.pollGamepads = pollGamepads;
      updateGamepadUi(getConnectedGamepads(), null);
    })();

    // INICIAR EN LA PANTALLA DE INICIO ARCADE PIXEL ART
    checkDeviceOrientation();
    renderRanking();
    buildLevel(1);
    showArcadeScreen('title');
    if (typeof updateMenuSelection === 'function') updateMenuSelection(0, false);
    gameLoop();