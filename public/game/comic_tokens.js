(function (raiz) {
  'use strict';
  var AtlasSemantica = typeof module === 'object' && module.exports ? require('./semantic_table.js') : raiz.AtlasSemantica;
  var TABLA = AtlasSemantica.TABLA;
  var NEUTRAL = Object.freeze({ ink: '#1E1826', paper: '#F2F5F7', ocean: 'rgb(5,8,18)', cyan: '#00D2FF' });
  var FRONT_DOOR = Object.freeze({ ink: '#060B09', paper: '#94A3B8', 'LIVE.base': '#43F5A0',
    'PROPUESTA.base': '#FFB454', 'FIRMADO.base': '#5C7CFF', cyan: '#7FD1E8', 'NO_DATA.base': '#94A3B8' });
  // Source colours of Claude's static Capital materials, independent of status seals.
  function capitalStone(c, light) {
    var f = light === undefined ? 1 : light;
    var c8 = function (v) { return Math.max(0, Math.min(255, v * f)) | 0; };
    return 'rgb(' + c8(c[0]) + ',' + c8(c[1]) + ',' + c8(c[2]) + ')';
  }
  var CAPITAL_ART = Object.freeze({
    pearl: Object.freeze([226, 236, 234]), pearlShade: Object.freeze([190, 208, 210]),
    edge: 'rgba(10,30,45,0.32)', shadowCore: 'rgba(3,12,22,0.42)', shadowFade: 'rgba(3,12,22,0)',
    glass: 'rgba(170,235,240,0.30)', glassEdge: 'rgba(235,250,250,0.85)',
    glassRibs: 'rgba(235,250,250,0.45)', glassHighlight: 'rgba(255,255,255,0.7)',
    stone: capitalStone
  });
  var STROKE = Object.freeze({ border: 3.5, borderSmall: 2.5, shadow: Object.freeze([4, 4]), shadowSmall: Object.freeze([2.5, 2.5]) });
  var SEALS = Object.freeze(Object.keys(TABLA));
  function tone(seal) {
    if (!Object.prototype.hasOwnProperty.call(TABLA, seal)) {
      return { seal: 'NO_DATA', label: 'NO_DATA', cause: 'unknown seal', bands: null };
    }
    return { seal: seal, label: seal, bands: AtlasSemantica.bandas(TABLA[seal], AtlasSemantica.SAT, AtlasSemantica.LUZ) };
  }
  var AtlasComicTokens = Object.freeze({ NEUTRAL: NEUTRAL, FRONT_DOOR: FRONT_DOOR, CAPITAL_ART: CAPITAL_ART, STROKE: STROKE, SEALS: SEALS, tone: tone });
  if (typeof module === 'object' && module.exports) { module.exports = AtlasComicTokens; }
  else { raiz.AtlasComicTokens = AtlasComicTokens; }
})(typeof module === 'object' && module.exports ? this : (this || window));
