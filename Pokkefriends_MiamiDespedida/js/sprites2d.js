// ============================================================================
// js/sprites2d.js — MODO BIOMECÁNICA 3D PURA (SIN PNGs)
// Mantiene la interfaz window.PadelSprites2D para compatibilidad con dev_panel.js
// sin pisar Renderer3D.prototype.drawCharacter3D ni dibujar hojas PNG.
// ============================================================================
(function (window) {
  'use strict';

  let spriteModeEnabled = false;
  let forceEclipseTongas = false;
  let subtleAurasEnabled = true;

  window.PadelSprites2D = {
    getBakedFrame: () => null,
    getPixelPadel3D: () => null,
    getPixelBall3D: () => null,
    drawSubtlePixelAura: () => {},
    drawPixelSwingSlash: () => {},
    exportSpritesheetPNG: () => {},
    setEnabled: () => { spriteModeEnabled = false; },
    isEnabled: () => spriteModeEnabled,
    setEclipseTongas: (v) => { forceEclipseTongas = !!v; },
    isEclipseTongas: () => forceEclipseTongas,
    setAurasEnabled: (v) => { subtleAurasEnabled = !!v; },
    isAurasEnabled: () => subtleAurasEnabled,
    ROSTER_IDS: ['poke', 'tongas', 'cesar', 'fran', 'randy', 'brock'],
    STATES: [],
    SHEET_MAP: {},
    HI_BIT_MAP: {}
  };
})(window);
