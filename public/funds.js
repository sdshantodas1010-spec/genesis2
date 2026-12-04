"use strict";
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/qrcode/lib/can-promise.js
  var require_can_promise = __commonJS({
    "node_modules/qrcode/lib/can-promise.js"(exports, module) {
      module.exports = function() {
        return typeof Promise === "function" && Promise.prototype && Promise.prototype.then;
      };
    }
  });

  // node_modules/qrcode/lib/core/utils.js
  var require_utils = __commonJS({
    "node_modules/qrcode/lib/core/utils.js"(exports) {
      var toSJISFunction;
      var CODEWORDS_COUNT = [
        0,
        // Not used
        26,
        44,
        70,
        100,
        134,
        172,
        196,
        242,
        292,
        346,
        404,
        466,
        532,
        581,
        655,
        733,
        815,
        901,
        991,
        1085,
        1156,
        1258,
        1364,
        1474,
        1588,
        1706,
        1828,
        1921,
        2051,
        2185,
        2323,
        2465,
        2611,
        2761,
        2876,
        3034,
        3196,
        3362,
        3532,
        3706
      ];
      exports.getSymbolSize = function getSymbolSize(version) {
        if (!version) throw new Error('"version" cannot be null or undefined');
        if (version < 1 || version > 40) throw new Error('"version" should be in range from 1 to 40');
        return version * 4 + 17;
      };
      exports.getSymbolTotalCodewords = function getSymbolTotalCodewords(version) {
        return CODEWORDS_COUNT[version];
      };
      exports.getBCHDigit = function(data) {
        let digit = 0;
        while (data !== 0) {
          digit++;
          data >>>= 1;
        }
        return digit;
      };
      exports.setToSJISFunction = function setToSJISFunction(f) {
        if (typeof f !== "function") {
          throw new Error('"toSJISFunc" is not a valid function.');
        }
        toSJISFunction = f;
      };
      exports.isKanjiModeEnabled = function() {
        return typeof toSJISFunction !== "undefined";
      };
      exports.toSJIS = function toSJIS(kanji) {
        return toSJISFunction(kanji);
      };
    }
  });

  // node_modules/qrcode/lib/core/error-correction-level.js
  var require_error_correction_level = __commonJS({
    "node_modules/qrcode/lib/core/error-correction-level.js"(exports) {
      exports.L = { bit: 1 };
      exports.M = { bit: 0 };
      exports.Q = { bit: 3 };
      exports.H = { bit: 2 };
      function fromString(string) {
        if (typeof string !== "string") {
          throw new Error("Param is not a string");
        }
        const lcStr = string.toLowerCase();
        switch (lcStr) {
          case "l":
          case "low":
            return exports.L;
          case "m":
          case "medium":
            return exports.M;
          case "q":
          case "quartile":
            return exports.Q;
          case "h":
          case "high":
            return exports.H;
          default:
            throw new Error("Unknown EC Level: " + string);
        }
      }
      exports.isValid = function isValid(level) {
        return level && typeof level.bit !== "undefined" && level.bit >= 0 && level.bit < 4;
      };
      exports.from = function from(value, defaultValue) {
        if (exports.isValid(value)) {
          return value;
        }
        try {
          return fromString(value);
        } catch (e) {
          return defaultValue;
        }
      };
    }
  });

  // node_modules/qrcode/lib/core/bit-buffer.js
  var require_bit_buffer = __commonJS({
    "node_modules/qrcode/lib/core/bit-buffer.js"(exports, module) {
      function BitBuffer() {
        this.buffer = [];
        this.length = 0;
      }
      BitBuffer.prototype = {
        get: function(index) {
          const bufIndex = Math.floor(index / 8);
          return (this.buffer[bufIndex] >>> 7 - index % 8 & 1) === 1;
        },
        put: function(num, length) {
          for (let i = 0; i < length; i++) {
            this.putBit((num >>> length - i - 1 & 1) === 1);
          }
        },
        getLengthInBits: function() {
          return this.length;
        },
        putBit: function(bit) {
          const bufIndex = Math.floor(this.length / 8);
          if (this.buffer.length <= bufIndex) {
            this.buffer.push(0);
          }
          if (bit) {
            this.buffer[bufIndex] |= 128 >>> this.length % 8;
          }
          this.length++;
        }
      };
      module.exports = BitBuffer;
    }
  });

  // node_modules/qrcode/lib/core/bit-matrix.js
  var require_bit_matrix = __commonJS({
    "node_modules/qrcode/lib/core/bit-matrix.js"(exports, module) {
      function BitMatrix(size) {
        if (!size || size < 1) {
          throw new Error("BitMatrix size must be defined and greater than 0");
        }
        this.size = size;
        this.data = new Uint8Array(size * size);
        this.reservedBit = new Uint8Array(size * size);
      }
      BitMatrix.prototype.set = function(row, col, value, reserved) {
        const index = row * this.size + col;
        this.data[index] = value;
        if (reserved) this.reservedBit[index] = true;
      };
      BitMatrix.prototype.get = function(row, col) {
        return this.data[row * this.size + col];
      };
      BitMatrix.prototype.xor = function(row, col, value) {
        this.data[row * this.size + col] ^= value;
      };
      BitMatrix.prototype.isReserved = function(row, col) {
        return this.reservedBit[row * this.size + col];
      };
      module.exports = BitMatrix;
    }
  });

  // node_modules/qrcode/lib/core/alignment-pattern.js
  var require_alignment_pattern = __commonJS({
    "node_modules/qrcode/lib/core/alignment-pattern.js"(exports) {
      var getSymbolSize = require_utils().getSymbolSize;
      exports.getRowColCoords = function getRowColCoords(version) {
        if (version === 1) return [];
        const posCount = Math.floor(version / 7) + 2;
        const size = getSymbolSize(version);
        const intervals = size === 145 ? 26 : Math.ceil((size - 13) / (2 * posCount - 2)) * 2;
        const positions = [size - 7];
        for (let i = 1; i < posCount - 1; i++) {
          positions[i] = positions[i - 1] - intervals;
        }
        positions.push(6);
        return positions.reverse();
      };
      exports.getPositions = function getPositions(version) {
        const coords = [];
        const pos = exports.getRowColCoords(version);
        const posLength = pos.length;
        for (let i = 0; i < posLength; i++) {
          for (let j = 0; j < posLength; j++) {
            if (i === 0 && j === 0 || // top-left
            i === 0 && j === posLength - 1 || // bottom-left
            i === posLength - 1 && j === 0) {
              continue;
            }
            coords.push([pos[i], pos[j]]);
          }
        }
        return coords;
      };
    }
  });

  // node_modules/qrcode/lib/core/finder-pattern.js
  var require_finder_pattern = __commonJS({
    "node_modules/qrcode/lib/core/finder-pattern.js"(exports) {
      var getSymbolSize = require_utils().getSymbolSize;
      var FINDER_PATTERN_SIZE = 7;
      exports.getPositions = function getPositions(version) {
        const size = getSymbolSize(version);
        return [
          // top-left
          [0, 0],
          // top-right
          [size - FINDER_PATTERN_SIZE, 0],
          // bottom-left
          [0, size - FINDER_PATTERN_SIZE]
        ];
      };
    }
  });

  // node_modules/qrcode/lib/core/mask-pattern.js
  var require_mask_pattern = __commonJS({
    "node_modules/qrcode/lib/core/mask-pattern.js"(exports) {
      exports.Patterns = {
        PATTERN000: 0,
        PATTERN001: 1,
        PATTERN010: 2,
        PATTERN011: 3,
        PATTERN100: 4,
        PATTERN101: 5,
        PATTERN110: 6,
        PATTERN111: 7
      };
      var PenaltyScores = {
        N1: 3,
        N2: 3,
        N3: 40,
        N4: 10
      };
      exports.isValid = function isValid(mask) {
        return mask != null && mask !== "" && !isNaN(mask) && mask >= 0 && mask <= 7;
      };
      exports.from = function from(value) {
        return exports.isValid(value) ? parseInt(value, 10) : void 0;
      };
      exports.getPenaltyN1 = function getPenaltyN1(data) {
        const size = data.size;
        let points = 0;
        let sameCountCol = 0;
        let sameCountRow = 0;
        let lastCol = null;
        let lastRow = null;
        for (let row = 0; row < size; row++) {
          sameCountCol = sameCountRow = 0;
          lastCol = lastRow = null;
          for (let col = 0; col < size; col++) {
            let module2 = data.get(row, col);
            if (module2 === lastCol) {
              sameCountCol++;
            } else {
              if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
              lastCol = module2;
              sameCountCol = 1;
            }
            module2 = data.get(col, row);
            if (module2 === lastRow) {
              sameCountRow++;
            } else {
              if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
              lastRow = module2;
              sameCountRow = 1;
            }
          }
          if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
          if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
        }
        return points;
      };
      exports.getPenaltyN2 = function getPenaltyN2(data) {
        const size = data.size;
        let points = 0;
        for (let row = 0; row < size - 1; row++) {
          for (let col = 0; col < size - 1; col++) {
            const last = data.get(row, col) + data.get(row, col + 1) + data.get(row + 1, col) + data.get(row + 1, col + 1);
            if (last === 4 || last === 0) points++;
          }
        }
        return points * PenaltyScores.N2;
      };
      exports.getPenaltyN3 = function getPenaltyN3(data) {
        const size = data.size;
        let points = 0;
        let bitsCol = 0;
        let bitsRow = 0;
        for (let row = 0; row < size; row++) {
          bitsCol = bitsRow = 0;
          for (let col = 0; col < size; col++) {
            bitsCol = bitsCol << 1 & 2047 | data.get(row, col);
            if (col >= 10 && (bitsCol === 1488 || bitsCol === 93)) points++;
            bitsRow = bitsRow << 1 & 2047 | data.get(col, row);
            if (col >= 10 && (bitsRow === 1488 || bitsRow === 93)) points++;
          }
        }
        return points * PenaltyScores.N3;
      };
      exports.getPenaltyN4 = function getPenaltyN4(data) {
        let darkCount = 0;
        const modulesCount = data.data.length;
        for (let i = 0; i < modulesCount; i++) darkCount += data.data[i];
        const k = Math.abs(Math.ceil(darkCount * 100 / modulesCount / 5) - 10);
        return k * PenaltyScores.N4;
      };
      function getMaskAt(maskPattern, i, j) {
        switch (maskPattern) {
          case exports.Patterns.PATTERN000:
            return (i + j) % 2 === 0;
          case exports.Patterns.PATTERN001:
            return i % 2 === 0;
          case exports.Patterns.PATTERN010:
            return j % 3 === 0;
          case exports.Patterns.PATTERN011:
            return (i + j) % 3 === 0;
          case exports.Patterns.PATTERN100:
            return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
          case exports.Patterns.PATTERN101:
            return i * j % 2 + i * j % 3 === 0;
          case exports.Patterns.PATTERN110:
            return (i * j % 2 + i * j % 3) % 2 === 0;
          case exports.Patterns.PATTERN111:
            return (i * j % 3 + (i + j) % 2) % 2 === 0;
          default:
            throw new Error("bad maskPattern:" + maskPattern);
        }
      }
      exports.applyMask = function applyMask(pattern, data) {
        const size = data.size;
        for (let col = 0; col < size; col++) {
          for (let row = 0; row < size; row++) {
            if (data.isReserved(row, col)) continue;
            data.xor(row, col, getMaskAt(pattern, row, col));
          }
        }
      };
      exports.getBestMask = function getBestMask(data, setupFormatFunc) {
        const numPatterns = Object.keys(exports.Patterns).length;
        let bestPattern = 0;
        let lowerPenalty = Infinity;
        for (let p = 0; p < numPatterns; p++) {
          setupFormatFunc(p);
          exports.applyMask(p, data);
          const penalty = exports.getPenaltyN1(data) + exports.getPenaltyN2(data) + exports.getPenaltyN3(data) + exports.getPenaltyN4(data);
          exports.applyMask(p, data);
          if (penalty < lowerPenalty) {
            lowerPenalty = penalty;
            bestPattern = p;
          }
        }
        return bestPattern;
      };
    }
  });

  // node_modules/qrcode/lib/core/error-correction-code.js
  var require_error_correction_code = __commonJS({
    "node_modules/qrcode/lib/core/error-correction-code.js"(exports) {
      var ECLevel = require_error_correction_level();
      var EC_BLOCKS_TABLE = [
        // L  M  Q  H
        1,
        1,
        1,
        1,
        1,
        1,
        1,
        1,
        1,
        1,
        2,
        2,
        1,
        2,
        2,
        4,
        1,
        2,
        4,
        4,
        2,
        4,
        4,
        4,
        2,
        4,
        6,
        5,
        2,
        4,
        6,
        6,
        2,
        5,
        8,
        8,
        4,
        5,
        8,
        8,
        4,
        5,
        8,
        11,
        4,
        8,
        10,
        11,
        4,
        9,
        12,
        16,
        4,
        9,
        16,
        16,
        6,
        10,
        12,
        18,
        6,
        10,
        17,
        16,
        6,
        11,
        16,
        19,
        6,
        13,
        18,
        21,
        7,
        14,
        21,
        25,
        8,
        16,
        20,
        25,
        8,
        17,
        23,
        25,
        9,
        17,
        23,
        34,
        9,
        18,
        25,
        30,
        10,
        20,
        27,
        32,
        12,
        21,
        29,
        35,
        12,
        23,
        34,
        37,
        12,
        25,
        34,
        40,
        13,
        26,
        35,
        42,
        14,
        28,
        38,
        45,
        15,
        29,
        40,
        48,
        16,
        31,
        43,
        51,
        17,
        33,
        45,
        54,
        18,
        35,
        48,
        57,
        19,
        37,
        51,
        60,
        19,
        38,
        53,
        63,
        20,
        40,
        56,
        66,
        21,
        43,
        59,
        70,
        22,
        45,
        62,
        74,
        24,
        47,
        65,
        77,
        25,
        49,
        68,
        81
      ];
      var EC_CODEWORDS_TABLE = [
        // L  M  Q  H
        7,
        10,
        13,
        17,
        10,
        16,
        22,
        28,
        15,
        26,
        36,
        44,
        20,
        36,
        52,
        64,
        26,
        48,
        72,
        88,
        36,
        64,
        96,
        112,
        40,
        72,
        108,
        130,
        48,
        88,
        132,
        156,
        60,
        110,
        160,
        192,
        72,
        130,
        192,
        224,
        80,
        150,
        224,
        264,
        96,
        176,
        260,
        308,
        104,
        198,
        288,
        352,
        120,
        216,
        320,
        384,
        132,
        240,
        360,
        432,
        144,
        280,
        408,
        480,
        168,
        308,
        448,
        532,
        180,
        338,
        504,
        588,
        196,
        364,
        546,
        650,
        224,
        416,
        600,
        700,
        224,
        442,
        644,
        750,
        252,
        476,
        690,
        816,
        270,
        504,
        750,
        900,
        300,
        560,
        810,
        960,
        312,
        588,
        870,
        1050,
        336,
        644,
        952,
        1110,
        360,
        700,
        1020,
        1200,
        390,
        728,
        1050,
        1260,
        420,
        784,
        1140,
        1350,
        450,
        812,
        1200,
        1440,
        480,
        868,
        1290,
        1530,
        510,
        924,
        1350,
        1620,
        540,
        980,
        1440,
        1710,
        570,
        1036,
        1530,
        1800,
        570,
        1064,
        1590,
        1890,
        600,
        1120,
        1680,
        1980,
        630,
        1204,
        1770,
        2100,
        660,
        1260,
        1860,
        2220,
        720,
        1316,
        1950,
        2310,
        750,
        1372,
        2040,
        2430
      ];
      exports.getBlocksCount = function getBlocksCount(version, errorCorrectionLevel) {
        switch (errorCorrectionLevel) {
          case ECLevel.L:
            return EC_BLOCKS_TABLE[(version - 1) * 4 + 0];
          case ECLevel.M:
            return EC_BLOCKS_TABLE[(version - 1) * 4 + 1];
          case ECLevel.Q:
            return EC_BLOCKS_TABLE[(version - 1) * 4 + 2];
          case ECLevel.H:
            return EC_BLOCKS_TABLE[(version - 1) * 4 + 3];
          default:
            return void 0;
        }
      };
      exports.getTotalCodewordsCount = function getTotalCodewordsCount(version, errorCorrectionLevel) {
        switch (errorCorrectionLevel) {
          case ECLevel.L:
            return EC_CODEWORDS_TABLE[(version - 1) * 4 + 0];
          case ECLevel.M:
            return EC_CODEWORDS_TABLE[(version - 1) * 4 + 1];
          case ECLevel.Q:
            return EC_CODEWORDS_TABLE[(version - 1) * 4 + 2];
          case ECLevel.H:
            return EC_CODEWORDS_TABLE[(version - 1) * 4 + 3];
          default:
            return void 0;
        }
      };
    }
  });

  // node_modules/qrcode/lib/core/galois-field.js
  var require_galois_field = __commonJS({
    "node_modules/qrcode/lib/core/galois-field.js"(exports) {
      var EXP_TABLE = new Uint8Array(512);
      var LOG_TABLE = new Uint8Array(256);
      (function initTables() {
        let x = 1;
        for (let i = 0; i < 255; i++) {
          EXP_TABLE[i] = x;
          LOG_TABLE[x] = i;
          x <<= 1;
          if (x & 256) {
            x ^= 285;
          }
        }
        for (let i = 255; i < 512; i++) {
          EXP_TABLE[i] = EXP_TABLE[i - 255];
        }
      })();
      exports.log = function log(n) {
        if (n < 1) throw new Error("log(" + n + ")");
        return LOG_TABLE[n];
      };
      exports.exp = function exp(n) {
        return EXP_TABLE[n];
      };
      exports.mul = function mul(x, y) {
        if (x === 0 || y === 0) return 0;
        return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
      };
    }
  });

  // node_modules/qrcode/lib/core/polynomial.js
  var require_polynomial = __commonJS({
    "node_modules/qrcode/lib/core/polynomial.js"(exports) {
      var GF = require_galois_field();
      exports.mul = function mul(p1, p2) {
        const coeff = new Uint8Array(p1.length + p2.length - 1);
        for (let i = 0; i < p1.length; i++) {
          for (let j = 0; j < p2.length; j++) {
            coeff[i + j] ^= GF.mul(p1[i], p2[j]);
          }
        }
        return coeff;
      };
      exports.mod = function mod(divident, divisor) {
        let result = new Uint8Array(divident);
        while (result.length - divisor.length >= 0) {
          const coeff = result[0];
          for (let i = 0; i < divisor.length; i++) {
            result[i] ^= GF.mul(divisor[i], coeff);
          }
          let offset = 0;
          while (offset < result.length && result[offset] === 0) offset++;
          result = result.slice(offset);
        }
        return result;
      };
      exports.generateECPolynomial = function generateECPolynomial(degree) {
        let poly = new Uint8Array([1]);
        for (let i = 0; i < degree; i++) {
          poly = exports.mul(poly, new Uint8Array([1, GF.exp(i)]));
        }
        return poly;
      };
    }
  });

  // node_modules/qrcode/lib/core/reed-solomon-encoder.js
  var require_reed_solomon_encoder = __commonJS({
    "node_modules/qrcode/lib/core/reed-solomon-encoder.js"(exports, module) {
      var Polynomial = require_polynomial();
      function ReedSolomonEncoder(degree) {
        this.genPoly = void 0;
        this.degree = degree;
        if (this.degree) this.initialize(this.degree);
      }
      ReedSolomonEncoder.prototype.initialize = function initialize(degree) {
        this.degree = degree;
        this.genPoly = Polynomial.generateECPolynomial(this.degree);
      };
      ReedSolomonEncoder.prototype.encode = function encode(data) {
        if (!this.genPoly) {
          throw new Error("Encoder not initialized");
        }
        const paddedData = new Uint8Array(data.length + this.degree);
        paddedData.set(data);
        const remainder = Polynomial.mod(paddedData, this.genPoly);
        const start = this.degree - remainder.length;
        if (start > 0) {
          const buff = new Uint8Array(this.degree);
          buff.set(remainder, start);
          return buff;
        }
        return remainder;
      };
      module.exports = ReedSolomonEncoder;
    }
  });

  // node_modules/qrcode/lib/core/version-check.js
  var require_version_check = __commonJS({
    "node_modules/qrcode/lib/core/version-check.js"(exports) {
      exports.isValid = function isValid(version) {
        return !isNaN(version) && version >= 1 && version <= 40;
      };
    }
  });

  // node_modules/qrcode/lib/core/regex.js
  var require_regex = __commonJS({
    "node_modules/qrcode/lib/core/regex.js"(exports) {
      var numeric = "[0-9]+";
      var alphanumeric = "[A-Z $%*+\\-./:]+";
      var kanji = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
      kanji = kanji.replace(/u/g, "\\u");
      var byte = "(?:(?![A-Z0-9 $%*+\\-./:]|" + kanji + ")(?:.|[\r\n]))+";
      exports.KANJI = new RegExp(kanji, "g");
      exports.BYTE_KANJI = new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
      exports.BYTE = new RegExp(byte, "g");
      exports.NUMERIC = new RegExp(numeric, "g");
      exports.ALPHANUMERIC = new RegExp(alphanumeric, "g");
      var TEST_KANJI = new RegExp("^" + kanji + "$");
      var TEST_NUMERIC = new RegExp("^" + numeric + "$");
      var TEST_ALPHANUMERIC = new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
      exports.testKanji = function testKanji(str) {
        return TEST_KANJI.test(str);
      };
      exports.testNumeric = function testNumeric(str) {
        return TEST_NUMERIC.test(str);
      };
      exports.testAlphanumeric = function testAlphanumeric(str) {
        return TEST_ALPHANUMERIC.test(str);
      };
    }
  });

  // node_modules/qrcode/lib/core/mode.js
  var require_mode = __commonJS({
    "node_modules/qrcode/lib/core/mode.js"(exports) {
      var VersionCheck = require_version_check();
      var Regex = require_regex();
      exports.NUMERIC = {
        id: "Numeric",
        bit: 1 << 0,
        ccBits: [10, 12, 14]
      };
      exports.ALPHANUMERIC = {
        id: "Alphanumeric",
        bit: 1 << 1,
        ccBits: [9, 11, 13]
      };
      exports.BYTE = {
        id: "Byte",
        bit: 1 << 2,
        ccBits: [8, 16, 16]
      };
      exports.KANJI = {
        id: "Kanji",
        bit: 1 << 3,
        ccBits: [8, 10, 12]
      };
      exports.MIXED = {
        bit: -1
      };
      exports.getCharCountIndicator = function getCharCountIndicator(mode, version) {
        if (!mode.ccBits) throw new Error("Invalid mode: " + mode);
        if (!VersionCheck.isValid(version)) {
          throw new Error("Invalid version: " + version);
        }
        if (version >= 1 && version < 10) return mode.ccBits[0];
        else if (version < 27) return mode.ccBits[1];
        return mode.ccBits[2];
      };
      exports.getBestModeForData = function getBestModeForData(dataStr) {
        if (Regex.testNumeric(dataStr)) return exports.NUMERIC;
        else if (Regex.testAlphanumeric(dataStr)) return exports.ALPHANUMERIC;
        else if (Regex.testKanji(dataStr)) return exports.KANJI;
        else return exports.BYTE;
      };
      exports.toString = function toString(mode) {
        if (mode && mode.id) return mode.id;
        throw new Error("Invalid mode");
      };
      exports.isValid = function isValid(mode) {
        return mode && mode.bit && mode.ccBits;
      };
      function fromString(string) {
        if (typeof string !== "string") {
          throw new Error("Param is not a string");
        }
        const lcStr = string.toLowerCase();
        switch (lcStr) {
          case "numeric":
            return exports.NUMERIC;
          case "alphanumeric":
            return exports.ALPHANUMERIC;
          case "kanji":
            return exports.KANJI;
          case "byte":
            return exports.BYTE;
          default:
            throw new Error("Unknown mode: " + string);
        }
      }
      exports.from = function from(value, defaultValue) {
        if (exports.isValid(value)) {
          return value;
        }
        try {
          return fromString(value);
        } catch (e) {
          return defaultValue;
        }
      };
    }
  });

  // node_modules/qrcode/lib/core/version.js
  var require_version = __commonJS({
    "node_modules/qrcode/lib/core/version.js"(exports) {
      var Utils = require_utils();
      var ECCode = require_error_correction_code();
      var ECLevel = require_error_correction_level();
      var Mode = require_mode();
      var VersionCheck = require_version_check();
      var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
      var G18_BCH = Utils.getBCHDigit(G18);
      function getBestVersionForDataLength(mode, length, errorCorrectionLevel) {
        for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
          if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, mode)) {
            return currentVersion;
          }
        }
        return void 0;
      }
      function getReservedBitsCount(mode, version) {
        return Mode.getCharCountIndicator(mode, version) + 4;
      }
      function getTotalBitsFromDataArray(segments, version) {
        let totalBits = 0;
        segments.forEach(function(data) {
          const reservedBits = getReservedBitsCount(data.mode, version);
          totalBits += reservedBits + data.getBitsLength();
        });
        return totalBits;
      }
      function getBestVersionForMixedData(segments, errorCorrectionLevel) {
        for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
          const length = getTotalBitsFromDataArray(segments, currentVersion);
          if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, Mode.MIXED)) {
            return currentVersion;
          }
        }
        return void 0;
      }
      exports.from = function from(value, defaultValue) {
        if (VersionCheck.isValid(value)) {
          return parseInt(value, 10);
        }
        return defaultValue;
      };
      exports.getCapacity = function getCapacity(version, errorCorrectionLevel, mode) {
        if (!VersionCheck.isValid(version)) {
          throw new Error("Invalid QR Code version");
        }
        if (typeof mode === "undefined") mode = Mode.BYTE;
        const totalCodewords = Utils.getSymbolTotalCodewords(version);
        const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
        const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
        if (mode === Mode.MIXED) return dataTotalCodewordsBits;
        const usableBits = dataTotalCodewordsBits - getReservedBitsCount(mode, version);
        switch (mode) {
          case Mode.NUMERIC:
            return Math.floor(usableBits / 10 * 3);
          case Mode.ALPHANUMERIC:
            return Math.floor(usableBits / 11 * 2);
          case Mode.KANJI:
            return Math.floor(usableBits / 13);
          case Mode.BYTE:
          default:
            return Math.floor(usableBits / 8);
        }
      };
      exports.getBestVersionForData = function getBestVersionForData(data, errorCorrectionLevel) {
        let seg;
        const ecl = ECLevel.from(errorCorrectionLevel, ECLevel.M);
        if (Array.isArray(data)) {
          if (data.length > 1) {
            return getBestVersionForMixedData(data, ecl);
          }
          if (data.length === 0) {
            return 1;
          }
          seg = data[0];
        } else {
          seg = data;
        }
        return getBestVersionForDataLength(seg.mode, seg.getLength(), ecl);
      };
      exports.getEncodedBits = function getEncodedBits(version) {
        if (!VersionCheck.isValid(version) || version < 7) {
          throw new Error("Invalid QR Code version");
        }
        let d = version << 12;
        while (Utils.getBCHDigit(d) - G18_BCH >= 0) {
          d ^= G18 << Utils.getBCHDigit(d) - G18_BCH;
        }
        return version << 12 | d;
      };
    }
  });

  // node_modules/qrcode/lib/core/format-info.js
  var require_format_info = __commonJS({
    "node_modules/qrcode/lib/core/format-info.js"(exports) {
      var Utils = require_utils();
      var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
      var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
      var G15_BCH = Utils.getBCHDigit(G15);
      exports.getEncodedBits = function getEncodedBits(errorCorrectionLevel, mask) {
        const data = errorCorrectionLevel.bit << 3 | mask;
        let d = data << 10;
        while (Utils.getBCHDigit(d) - G15_BCH >= 0) {
          d ^= G15 << Utils.getBCHDigit(d) - G15_BCH;
        }
        return (data << 10 | d) ^ G15_MASK;
      };
    }
  });

  // node_modules/qrcode/lib/core/numeric-data.js
  var require_numeric_data = __commonJS({
    "node_modules/qrcode/lib/core/numeric-data.js"(exports, module) {
      var Mode = require_mode();
      function NumericData(data) {
        this.mode = Mode.NUMERIC;
        this.data = data.toString();
      }
      NumericData.getBitsLength = function getBitsLength(length) {
        return 10 * Math.floor(length / 3) + (length % 3 ? length % 3 * 3 + 1 : 0);
      };
      NumericData.prototype.getLength = function getLength() {
        return this.data.length;
      };
      NumericData.prototype.getBitsLength = function getBitsLength() {
        return NumericData.getBitsLength(this.data.length);
      };
      NumericData.prototype.write = function write(bitBuffer) {
        let i, group, value;
        for (i = 0; i + 3 <= this.data.length; i += 3) {
          group = this.data.substr(i, 3);
          value = parseInt(group, 10);
          bitBuffer.put(value, 10);
        }
        const remainingNum = this.data.length - i;
        if (remainingNum > 0) {
          group = this.data.substr(i);
          value = parseInt(group, 10);
          bitBuffer.put(value, remainingNum * 3 + 1);
        }
      };
      module.exports = NumericData;
    }
  });

  // node_modules/qrcode/lib/core/alphanumeric-data.js
  var require_alphanumeric_data = __commonJS({
    "node_modules/qrcode/lib/core/alphanumeric-data.js"(exports, module) {
      var Mode = require_mode();
      var ALPHA_NUM_CHARS = [
        "0",
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "I",
        "J",
        "K",
        "L",
        "M",
        "N",
        "O",
        "P",
        "Q",
        "R",
        "S",
        "T",
        "U",
        "V",
        "W",
        "X",
        "Y",
        "Z",
        " ",
        "$",
        "%",
        "*",
        "+",
        "-",
        ".",
        "/",
        ":"
      ];
      function AlphanumericData(data) {
        this.mode = Mode.ALPHANUMERIC;
        this.data = data;
      }
      AlphanumericData.getBitsLength = function getBitsLength(length) {
        return 11 * Math.floor(length / 2) + 6 * (length % 2);
      };
      AlphanumericData.prototype.getLength = function getLength() {
        return this.data.length;
      };
      AlphanumericData.prototype.getBitsLength = function getBitsLength() {
        return AlphanumericData.getBitsLength(this.data.length);
      };
      AlphanumericData.prototype.write = function write(bitBuffer) {
        let i;
        for (i = 0; i + 2 <= this.data.length; i += 2) {
          let value = ALPHA_NUM_CHARS.indexOf(this.data[i]) * 45;
          value += ALPHA_NUM_CHARS.indexOf(this.data[i + 1]);
          bitBuffer.put(value, 11);
        }
        if (this.data.length % 2) {
          bitBuffer.put(ALPHA_NUM_CHARS.indexOf(this.data[i]), 6);
        }
      };
      module.exports = AlphanumericData;
    }
  });

  // node_modules/qrcode/lib/core/byte-data.js
  var require_byte_data = __commonJS({
    "node_modules/qrcode/lib/core/byte-data.js"(exports, module) {
      var Mode = require_mode();
      function ByteData(data) {
        this.mode = Mode.BYTE;
        if (typeof data === "string") {
          this.data = new TextEncoder().encode(data);
        } else {
          this.data = new Uint8Array(data);
        }
      }
      ByteData.getBitsLength = function getBitsLength(length) {
        return length * 8;
      };
      ByteData.prototype.getLength = function getLength() {
        return this.data.length;
      };
      ByteData.prototype.getBitsLength = function getBitsLength() {
        return ByteData.getBitsLength(this.data.length);
      };
      ByteData.prototype.write = function(bitBuffer) {
        for (let i = 0, l = this.data.length; i < l; i++) {
          bitBuffer.put(this.data[i], 8);
        }
      };
      module.exports = ByteData;
    }
  });

  // node_modules/qrcode/lib/core/kanji-data.js
  var require_kanji_data = __commonJS({
    "node_modules/qrcode/lib/core/kanji-data.js"(exports, module) {
      var Mode = require_mode();
      var Utils = require_utils();
      function KanjiData(data) {
        this.mode = Mode.KANJI;
        this.data = data;
      }
      KanjiData.getBitsLength = function getBitsLength(length) {
        return length * 13;
      };
      KanjiData.prototype.getLength = function getLength() {
        return this.data.length;
      };
      KanjiData.prototype.getBitsLength = function getBitsLength() {
        return KanjiData.getBitsLength(this.data.length);
      };
      KanjiData.prototype.write = function(bitBuffer) {
        let i;
        for (i = 0; i < this.data.length; i++) {
          let value = Utils.toSJIS(this.data[i]);
          if (value >= 33088 && value <= 40956) {
            value -= 33088;
          } else if (value >= 57408 && value <= 60351) {
            value -= 49472;
          } else {
            throw new Error(
              "Invalid SJIS character: " + this.data[i] + "\nMake sure your charset is UTF-8"
            );
          }
          value = (value >>> 8 & 255) * 192 + (value & 255);
          bitBuffer.put(value, 13);
        }
      };
      module.exports = KanjiData;
    }
  });

  // node_modules/dijkstrajs/dijkstra.js
  var require_dijkstra = __commonJS({
    "node_modules/dijkstrajs/dijkstra.js"(exports, module) {
      "use strict";
      var dijkstra = {
        single_source_shortest_paths: function(graph, s, d) {
          var predecessors = {};
          var costs = {};
          costs[s] = 0;
          var open = dijkstra.PriorityQueue.make();
          open.push(s, 0);
          var closest, u, v, cost_of_s_to_u, adjacent_nodes, cost_of_e, cost_of_s_to_u_plus_cost_of_e, cost_of_s_to_v, first_visit;
          while (!open.empty()) {
            closest = open.pop();
            u = closest.value;
            cost_of_s_to_u = closest.cost;
            adjacent_nodes = graph[u] || {};
            for (v in adjacent_nodes) {
              if (adjacent_nodes.hasOwnProperty(v)) {
                cost_of_e = adjacent_nodes[v];
                cost_of_s_to_u_plus_cost_of_e = cost_of_s_to_u + cost_of_e;
                cost_of_s_to_v = costs[v];
                first_visit = typeof costs[v] === "undefined";
                if (first_visit || cost_of_s_to_v > cost_of_s_to_u_plus_cost_of_e) {
                  costs[v] = cost_of_s_to_u_plus_cost_of_e;
                  open.push(v, cost_of_s_to_u_plus_cost_of_e);
                  predecessors[v] = u;
                }
              }
            }
          }
          if (typeof d !== "undefined" && typeof costs[d] === "undefined") {
            var msg = ["Could not find a path from ", s, " to ", d, "."].join("");
            throw new Error(msg);
          }
          return predecessors;
        },
        extract_shortest_path_from_predecessor_list: function(predecessors, d) {
          var nodes = [];
          var u = d;
          var predecessor;
          while (u) {
            nodes.push(u);
            predecessor = predecessors[u];
            u = predecessors[u];
          }
          nodes.reverse();
          return nodes;
        },
        find_path: function(graph, s, d) {
          var predecessors = dijkstra.single_source_shortest_paths(graph, s, d);
          return dijkstra.extract_shortest_path_from_predecessor_list(
            predecessors,
            d
          );
        },
        /**
         * A very naive priority queue implementation.
         */
        PriorityQueue: {
          make: function(opts) {
            var T = dijkstra.PriorityQueue, t = {}, key;
            opts = opts || {};
            for (key in T) {
              if (T.hasOwnProperty(key)) {
                t[key] = T[key];
              }
            }
            t.queue = [];
            t.sorter = opts.sorter || T.default_sorter;
            return t;
          },
          default_sorter: function(a, b) {
            return a.cost - b.cost;
          },
          /**
           * Add a new item to the queue and ensure the highest priority element
           * is at the front of the queue.
           */
          push: function(value, cost) {
            var item = { value, cost };
            this.queue.push(item);
            this.queue.sort(this.sorter);
          },
          /**
           * Return the highest priority element in the queue.
           */
          pop: function() {
            return this.queue.shift();
          },
          empty: function() {
            return this.queue.length === 0;
          }
        }
      };
      if (typeof module !== "undefined") {
        module.exports = dijkstra;
      }
    }
  });

  // node_modules/qrcode/lib/core/segments.js
  var require_segments = __commonJS({
    "node_modules/qrcode/lib/core/segments.js"(exports) {
      var Mode = require_mode();
      var NumericData = require_numeric_data();
      var AlphanumericData = require_alphanumeric_data();
      var ByteData = require_byte_data();
      var KanjiData = require_kanji_data();
      var Regex = require_regex();
      var Utils = require_utils();
      var dijkstra = require_dijkstra();
      function getStringByteLength(str) {
        return unescape(encodeURIComponent(str)).length;
      }
      function getSegments(regex, mode, str) {
        const segments = [];
        let result;
        while ((result = regex.exec(str)) !== null) {
          segments.push({
            data: result[0],
            index: result.index,
            mode,
            length: result[0].length
          });
        }
        return segments;
      }
      function getSegmentsFromString(dataStr) {
        const numSegs = getSegments(Regex.NUMERIC, Mode.NUMERIC, dataStr);
        const alphaNumSegs = getSegments(Regex.ALPHANUMERIC, Mode.ALPHANUMERIC, dataStr);
        let byteSegs;
        let kanjiSegs;
        if (Utils.isKanjiModeEnabled()) {
          byteSegs = getSegments(Regex.BYTE, Mode.BYTE, dataStr);
          kanjiSegs = getSegments(Regex.KANJI, Mode.KANJI, dataStr);
        } else {
          byteSegs = getSegments(Regex.BYTE_KANJI, Mode.BYTE, dataStr);
          kanjiSegs = [];
        }
        const segs = numSegs.concat(alphaNumSegs, byteSegs, kanjiSegs);
        return segs.sort(function(s1, s2) {
          return s1.index - s2.index;
        }).map(function(obj) {
          return {
            data: obj.data,
            mode: obj.mode,
            length: obj.length
          };
        });
      }
      function getSegmentBitsLength(length, mode) {
        switch (mode) {
          case Mode.NUMERIC:
            return NumericData.getBitsLength(length);
          case Mode.ALPHANUMERIC:
            return AlphanumericData.getBitsLength(length);
          case Mode.KANJI:
            return KanjiData.getBitsLength(length);
          case Mode.BYTE:
            return ByteData.getBitsLength(length);
        }
      }
      function mergeSegments(segs) {
        return segs.reduce(function(acc, curr) {
          const prevSeg = acc.length - 1 >= 0 ? acc[acc.length - 1] : null;
          if (prevSeg && prevSeg.mode === curr.mode) {
            acc[acc.length - 1].data += curr.data;
            return acc;
          }
          acc.push(curr);
          return acc;
        }, []);
      }
      function buildNodes(segs) {
        const nodes = [];
        for (let i = 0; i < segs.length; i++) {
          const seg = segs[i];
          switch (seg.mode) {
            case Mode.NUMERIC:
              nodes.push([
                seg,
                { data: seg.data, mode: Mode.ALPHANUMERIC, length: seg.length },
                { data: seg.data, mode: Mode.BYTE, length: seg.length }
              ]);
              break;
            case Mode.ALPHANUMERIC:
              nodes.push([
                seg,
                { data: seg.data, mode: Mode.BYTE, length: seg.length }
              ]);
              break;
            case Mode.KANJI:
              nodes.push([
                seg,
                { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
              ]);
              break;
            case Mode.BYTE:
              nodes.push([
                { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
              ]);
          }
        }
        return nodes;
      }
      function buildGraph(nodes, version) {
        const table = {};
        const graph = { start: {} };
        let prevNodeIds = ["start"];
        for (let i = 0; i < nodes.length; i++) {
          const nodeGroup = nodes[i];
          const currentNodeIds = [];
          for (let j = 0; j < nodeGroup.length; j++) {
            const node = nodeGroup[j];
            const key = "" + i + j;
            currentNodeIds.push(key);
            table[key] = { node, lastCount: 0 };
            graph[key] = {};
            for (let n = 0; n < prevNodeIds.length; n++) {
              const prevNodeId = prevNodeIds[n];
              if (table[prevNodeId] && table[prevNodeId].node.mode === node.mode) {
                graph[prevNodeId][key] = getSegmentBitsLength(table[prevNodeId].lastCount + node.length, node.mode) - getSegmentBitsLength(table[prevNodeId].lastCount, node.mode);
                table[prevNodeId].lastCount += node.length;
              } else {
                if (table[prevNodeId]) table[prevNodeId].lastCount = node.length;
                graph[prevNodeId][key] = getSegmentBitsLength(node.length, node.mode) + 4 + Mode.getCharCountIndicator(node.mode, version);
              }
            }
          }
          prevNodeIds = currentNodeIds;
        }
        for (let n = 0; n < prevNodeIds.length; n++) {
          graph[prevNodeIds[n]].end = 0;
        }
        return { map: graph, table };
      }
      function buildSingleSegment(data, modesHint) {
        let mode;
        const bestMode = Mode.getBestModeForData(data);
        mode = Mode.from(modesHint, bestMode);
        if (mode !== Mode.BYTE && mode.bit < bestMode.bit) {
          throw new Error('"' + data + '" cannot be encoded with mode ' + Mode.toString(mode) + ".\n Suggested mode is: " + Mode.toString(bestMode));
        }
        if (mode === Mode.KANJI && !Utils.isKanjiModeEnabled()) {
          mode = Mode.BYTE;
        }
        switch (mode) {
          case Mode.NUMERIC:
            return new NumericData(data);
          case Mode.ALPHANUMERIC:
            return new AlphanumericData(data);
          case Mode.KANJI:
            return new KanjiData(data);
          case Mode.BYTE:
            return new ByteData(data);
        }
      }
      exports.fromArray = function fromArray(array) {
        return array.reduce(function(acc, seg) {
          if (typeof seg === "string") {
            acc.push(buildSingleSegment(seg, null));
          } else if (seg.data) {
            acc.push(buildSingleSegment(seg.data, seg.mode));
          }
          return acc;
        }, []);
      };
      exports.fromString = function fromString(data, version) {
        const segs = getSegmentsFromString(data, Utils.isKanjiModeEnabled());
        const nodes = buildNodes(segs);
        const graph = buildGraph(nodes, version);
        const path = dijkstra.find_path(graph.map, "start", "end");
        const optimizedSegs = [];
        for (let i = 1; i < path.length - 1; i++) {
          optimizedSegs.push(graph.table[path[i]].node);
        }
        return exports.fromArray(mergeSegments(optimizedSegs));
      };
      exports.rawSplit = function rawSplit(data) {
        return exports.fromArray(
          getSegmentsFromString(data, Utils.isKanjiModeEnabled())
        );
      };
    }
  });

  // node_modules/qrcode/lib/core/qrcode.js
  var require_qrcode = __commonJS({
    "node_modules/qrcode/lib/core/qrcode.js"(exports) {
      var Utils = require_utils();
      var ECLevel = require_error_correction_level();
      var BitBuffer = require_bit_buffer();
      var BitMatrix = require_bit_matrix();
      var AlignmentPattern = require_alignment_pattern();
      var FinderPattern = require_finder_pattern();
      var MaskPattern = require_mask_pattern();
      var ECCode = require_error_correction_code();
      var ReedSolomonEncoder = require_reed_solomon_encoder();
      var Version = require_version();
      var FormatInfo = require_format_info();
      var Mode = require_mode();
      var Segments = require_segments();
      function setupFinderPattern(matrix, version) {
        const size = matrix.size;
        const pos = FinderPattern.getPositions(version);
        for (let i = 0; i < pos.length; i++) {
          const row = pos[i][0];
          const col = pos[i][1];
          for (let r = -1; r <= 7; r++) {
            if (row + r <= -1 || size <= row + r) continue;
            for (let c = -1; c <= 7; c++) {
              if (col + c <= -1 || size <= col + c) continue;
              if (r >= 0 && r <= 6 && (c === 0 || c === 6) || c >= 0 && c <= 6 && (r === 0 || r === 6) || r >= 2 && r <= 4 && c >= 2 && c <= 4) {
                matrix.set(row + r, col + c, true, true);
              } else {
                matrix.set(row + r, col + c, false, true);
              }
            }
          }
        }
      }
      function setupTimingPattern(matrix) {
        const size = matrix.size;
        for (let r = 8; r < size - 8; r++) {
          const value = r % 2 === 0;
          matrix.set(r, 6, value, true);
          matrix.set(6, r, value, true);
        }
      }
      function setupAlignmentPattern(matrix, version) {
        const pos = AlignmentPattern.getPositions(version);
        for (let i = 0; i < pos.length; i++) {
          const row = pos[i][0];
          const col = pos[i][1];
          for (let r = -2; r <= 2; r++) {
            for (let c = -2; c <= 2; c++) {
              if (r === -2 || r === 2 || c === -2 || c === 2 || r === 0 && c === 0) {
                matrix.set(row + r, col + c, true, true);
              } else {
                matrix.set(row + r, col + c, false, true);
              }
            }
          }
        }
      }
      function setupVersionInfo(matrix, version) {
        const size = matrix.size;
        const bits = Version.getEncodedBits(version);
        let row, col, mod;
        for (let i = 0; i < 18; i++) {
          row = Math.floor(i / 3);
          col = i % 3 + size - 8 - 3;
          mod = (bits >> i & 1) === 1;
          matrix.set(row, col, mod, true);
          matrix.set(col, row, mod, true);
        }
      }
      function setupFormatInfo(matrix, errorCorrectionLevel, maskPattern) {
        const size = matrix.size;
        const bits = FormatInfo.getEncodedBits(errorCorrectionLevel, maskPattern);
        let i, mod;
        for (i = 0; i < 15; i++) {
          mod = (bits >> i & 1) === 1;
          if (i < 6) {
            matrix.set(i, 8, mod, true);
          } else if (i < 8) {
            matrix.set(i + 1, 8, mod, true);
          } else {
            matrix.set(size - 15 + i, 8, mod, true);
          }
          if (i < 8) {
            matrix.set(8, size - i - 1, mod, true);
          } else if (i < 9) {
            matrix.set(8, 15 - i - 1 + 1, mod, true);
          } else {
            matrix.set(8, 15 - i - 1, mod, true);
          }
        }
        matrix.set(size - 8, 8, 1, true);
      }
      function setupData(matrix, data) {
        const size = matrix.size;
        let inc = -1;
        let row = size - 1;
        let bitIndex = 7;
        let byteIndex = 0;
        for (let col = size - 1; col > 0; col -= 2) {
          if (col === 6) col--;
          while (true) {
            for (let c = 0; c < 2; c++) {
              if (!matrix.isReserved(row, col - c)) {
                let dark = false;
                if (byteIndex < data.length) {
                  dark = (data[byteIndex] >>> bitIndex & 1) === 1;
                }
                matrix.set(row, col - c, dark);
                bitIndex--;
                if (bitIndex === -1) {
                  byteIndex++;
                  bitIndex = 7;
                }
              }
            }
            row += inc;
            if (row < 0 || size <= row) {
              row -= inc;
              inc = -inc;
              break;
            }
          }
        }
      }
      function createData(version, errorCorrectionLevel, segments) {
        const buffer = new BitBuffer();
        segments.forEach(function(data) {
          buffer.put(data.mode.bit, 4);
          buffer.put(data.getLength(), Mode.getCharCountIndicator(data.mode, version));
          data.write(buffer);
        });
        const totalCodewords = Utils.getSymbolTotalCodewords(version);
        const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
        const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
        if (buffer.getLengthInBits() + 4 <= dataTotalCodewordsBits) {
          buffer.put(0, 4);
        }
        while (buffer.getLengthInBits() % 8 !== 0) {
          buffer.putBit(0);
        }
        const remainingByte = (dataTotalCodewordsBits - buffer.getLengthInBits()) / 8;
        for (let i = 0; i < remainingByte; i++) {
          buffer.put(i % 2 ? 17 : 236, 8);
        }
        return createCodewords(buffer, version, errorCorrectionLevel);
      }
      function createCodewords(bitBuffer, version, errorCorrectionLevel) {
        const totalCodewords = Utils.getSymbolTotalCodewords(version);
        const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
        const dataTotalCodewords = totalCodewords - ecTotalCodewords;
        const ecTotalBlocks = ECCode.getBlocksCount(version, errorCorrectionLevel);
        const blocksInGroup2 = totalCodewords % ecTotalBlocks;
        const blocksInGroup1 = ecTotalBlocks - blocksInGroup2;
        const totalCodewordsInGroup1 = Math.floor(totalCodewords / ecTotalBlocks);
        const dataCodewordsInGroup1 = Math.floor(dataTotalCodewords / ecTotalBlocks);
        const dataCodewordsInGroup2 = dataCodewordsInGroup1 + 1;
        const ecCount = totalCodewordsInGroup1 - dataCodewordsInGroup1;
        const rs = new ReedSolomonEncoder(ecCount);
        let offset = 0;
        const dcData = new Array(ecTotalBlocks);
        const ecData = new Array(ecTotalBlocks);
        let maxDataSize = 0;
        const buffer = new Uint8Array(bitBuffer.buffer);
        for (let b = 0; b < ecTotalBlocks; b++) {
          const dataSize = b < blocksInGroup1 ? dataCodewordsInGroup1 : dataCodewordsInGroup2;
          dcData[b] = buffer.slice(offset, offset + dataSize);
          ecData[b] = rs.encode(dcData[b]);
          offset += dataSize;
          maxDataSize = Math.max(maxDataSize, dataSize);
        }
        const data = new Uint8Array(totalCodewords);
        let index = 0;
        let i, r;
        for (i = 0; i < maxDataSize; i++) {
          for (r = 0; r < ecTotalBlocks; r++) {
            if (i < dcData[r].length) {
              data[index++] = dcData[r][i];
            }
          }
        }
        for (i = 0; i < ecCount; i++) {
          for (r = 0; r < ecTotalBlocks; r++) {
            data[index++] = ecData[r][i];
          }
        }
        return data;
      }
      function createSymbol(data, version, errorCorrectionLevel, maskPattern) {
        let segments;
        if (Array.isArray(data)) {
          segments = Segments.fromArray(data);
        } else if (typeof data === "string") {
          let estimatedVersion = version;
          if (!estimatedVersion) {
            const rawSegments = Segments.rawSplit(data);
            estimatedVersion = Version.getBestVersionForData(rawSegments, errorCorrectionLevel);
          }
          segments = Segments.fromString(data, estimatedVersion || 40);
        } else {
          throw new Error("Invalid data");
        }
        const bestVersion = Version.getBestVersionForData(segments, errorCorrectionLevel);
        if (!bestVersion) {
          throw new Error("The amount of data is too big to be stored in a QR Code");
        }
        if (!version) {
          version = bestVersion;
        } else if (version < bestVersion) {
          throw new Error(
            "\nThe chosen QR Code version cannot contain this amount of data.\nMinimum version required to store current data is: " + bestVersion + ".\n"
          );
        }
        const dataBits = createData(version, errorCorrectionLevel, segments);
        const moduleCount = Utils.getSymbolSize(version);
        const modules = new BitMatrix(moduleCount);
        setupFinderPattern(modules, version);
        setupTimingPattern(modules);
        setupAlignmentPattern(modules, version);
        setupFormatInfo(modules, errorCorrectionLevel, 0);
        if (version >= 7) {
          setupVersionInfo(modules, version);
        }
        setupData(modules, dataBits);
        if (isNaN(maskPattern)) {
          maskPattern = MaskPattern.getBestMask(
            modules,
            setupFormatInfo.bind(null, modules, errorCorrectionLevel)
          );
        }
        MaskPattern.applyMask(maskPattern, modules);
        setupFormatInfo(modules, errorCorrectionLevel, maskPattern);
        return {
          modules,
          version,
          errorCorrectionLevel,
          maskPattern,
          segments
        };
      }
      exports.create = function create(data, options) {
        if (typeof data === "undefined" || data === "") {
          throw new Error("No input text");
        }
        let errorCorrectionLevel = ECLevel.M;
        let version;
        let mask;
        if (typeof options !== "undefined") {
          errorCorrectionLevel = ECLevel.from(options.errorCorrectionLevel, ECLevel.M);
          version = Version.from(options.version);
          mask = MaskPattern.from(options.maskPattern);
          if (options.toSJISFunc) {
            Utils.setToSJISFunction(options.toSJISFunc);
          }
        }
        return createSymbol(data, version, errorCorrectionLevel, mask);
      };
    }
  });

  // node_modules/qrcode/lib/renderer/utils.js
  var require_utils2 = __commonJS({
    "node_modules/qrcode/lib/renderer/utils.js"(exports) {
      function hex2rgba(hex) {
        if (typeof hex === "number") {
          hex = hex.toString();
        }
        if (typeof hex !== "string") {
          throw new Error("Color should be defined as hex string");
        }
        let hexCode = hex.slice().replace("#", "").split("");
        if (hexCode.length < 3 || hexCode.length === 5 || hexCode.length > 8) {
          throw new Error("Invalid hex color: " + hex);
        }
        if (hexCode.length === 3 || hexCode.length === 4) {
          hexCode = Array.prototype.concat.apply([], hexCode.map(function(c) {
            return [c, c];
          }));
        }
        if (hexCode.length === 6) hexCode.push("F", "F");
        const hexValue = parseInt(hexCode.join(""), 16);
        return {
          r: hexValue >> 24 & 255,
          g: hexValue >> 16 & 255,
          b: hexValue >> 8 & 255,
          a: hexValue & 255,
          hex: "#" + hexCode.slice(0, 6).join("")
        };
      }
      exports.getOptions = function getOptions(options) {
        if (!options) options = {};
        if (!options.color) options.color = {};
        const margin = typeof options.margin === "undefined" || options.margin === null || options.margin < 0 ? 4 : options.margin;
        const width = options.width && options.width >= 21 ? options.width : void 0;
        const scale = options.scale || 4;
        return {
          width,
          scale: width ? 4 : scale,
          margin,
          color: {
            dark: hex2rgba(options.color.dark || "#000000ff"),
            light: hex2rgba(options.color.light || "#ffffffff")
          },
          type: options.type,
          rendererOpts: options.rendererOpts || {}
        };
      };
      exports.getScale = function getScale(qrSize, opts) {
        return opts.width && opts.width >= qrSize + opts.margin * 2 ? opts.width / (qrSize + opts.margin * 2) : opts.scale;
      };
      exports.getImageWidth = function getImageWidth(qrSize, opts) {
        const scale = exports.getScale(qrSize, opts);
        return Math.floor((qrSize + opts.margin * 2) * scale);
      };
      exports.qrToImageData = function qrToImageData(imgData, qr, opts) {
        const size = qr.modules.size;
        const data = qr.modules.data;
        const scale = exports.getScale(size, opts);
        const symbolSize = Math.floor((size + opts.margin * 2) * scale);
        const scaledMargin = opts.margin * scale;
        const palette = [opts.color.light, opts.color.dark];
        for (let i = 0; i < symbolSize; i++) {
          for (let j = 0; j < symbolSize; j++) {
            let posDst = (i * symbolSize + j) * 4;
            let pxColor = opts.color.light;
            if (i >= scaledMargin && j >= scaledMargin && i < symbolSize - scaledMargin && j < symbolSize - scaledMargin) {
              const iSrc = Math.floor((i - scaledMargin) / scale);
              const jSrc = Math.floor((j - scaledMargin) / scale);
              pxColor = palette[data[iSrc * size + jSrc] ? 1 : 0];
            }
            imgData[posDst++] = pxColor.r;
            imgData[posDst++] = pxColor.g;
            imgData[posDst++] = pxColor.b;
            imgData[posDst] = pxColor.a;
          }
        }
      };
    }
  });

  // node_modules/qrcode/lib/renderer/canvas.js
  var require_canvas = __commonJS({
    "node_modules/qrcode/lib/renderer/canvas.js"(exports) {
      var Utils = require_utils2();
      function clearCanvas(ctx, canvas, size) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (!canvas.style) canvas.style = {};
        canvas.height = size;
        canvas.width = size;
        canvas.style.height = size + "px";
        canvas.style.width = size + "px";
      }
      function getCanvasElement() {
        try {
          return document.createElement("canvas");
        } catch (e) {
          throw new Error("You need to specify a canvas element");
        }
      }
      exports.render = function render(qrData, canvas, options) {
        let opts = options;
        let canvasEl = canvas;
        if (typeof opts === "undefined" && (!canvas || !canvas.getContext)) {
          opts = canvas;
          canvas = void 0;
        }
        if (!canvas) {
          canvasEl = getCanvasElement();
        }
        opts = Utils.getOptions(opts);
        const size = Utils.getImageWidth(qrData.modules.size, opts);
        const ctx = canvasEl.getContext("2d");
        const image = ctx.createImageData(size, size);
        Utils.qrToImageData(image.data, qrData, opts);
        clearCanvas(ctx, canvasEl, size);
        ctx.putImageData(image, 0, 0);
        return canvasEl;
      };
      exports.renderToDataURL = function renderToDataURL(qrData, canvas, options) {
        let opts = options;
        if (typeof opts === "undefined" && (!canvas || !canvas.getContext)) {
          opts = canvas;
          canvas = void 0;
        }
        if (!opts) opts = {};
        const canvasEl = exports.render(qrData, canvas, opts);
        const type = opts.type || "image/png";
        const rendererOpts = opts.rendererOpts || {};
        return canvasEl.toDataURL(type, rendererOpts.quality);
      };
    }
  });

  // node_modules/qrcode/lib/renderer/svg-tag.js
  var require_svg_tag = __commonJS({
    "node_modules/qrcode/lib/renderer/svg-tag.js"(exports) {
      var Utils = require_utils2();
      function getColorAttrib(color, attrib) {
        const alpha = color.a / 255;
        const str = attrib + '="' + color.hex + '"';
        return alpha < 1 ? str + " " + attrib + '-opacity="' + alpha.toFixed(2).slice(1) + '"' : str;
      }
      function svgCmd(cmd, x, y) {
        let str = cmd + x;
        if (typeof y !== "undefined") str += " " + y;
        return str;
      }
      function qrToPath(data, size, margin) {
        let path = "";
        let moveBy = 0;
        let newRow = false;
        let lineLength = 0;
        for (let i = 0; i < data.length; i++) {
          const col = Math.floor(i % size);
          const row = Math.floor(i / size);
          if (!col && !newRow) newRow = true;
          if (data[i]) {
            lineLength++;
            if (!(i > 0 && col > 0 && data[i - 1])) {
              path += newRow ? svgCmd("M", col + margin, 0.5 + row + margin) : svgCmd("m", moveBy, 0);
              moveBy = 0;
              newRow = false;
            }
            if (!(col + 1 < size && data[i + 1])) {
              path += svgCmd("h", lineLength);
              lineLength = 0;
            }
          } else {
            moveBy++;
          }
        }
        return path;
      }
      exports.render = function render(qrData, options, cb) {
        const opts = Utils.getOptions(options);
        const size = qrData.modules.size;
        const data = qrData.modules.data;
        const qrcodesize = size + opts.margin * 2;
        const bg = !opts.color.light.a ? "" : "<path " + getColorAttrib(opts.color.light, "fill") + ' d="M0 0h' + qrcodesize + "v" + qrcodesize + 'H0z"/>';
        const path = "<path " + getColorAttrib(opts.color.dark, "stroke") + ' d="' + qrToPath(data, size, opts.margin) + '"/>';
        const viewBox = 'viewBox="0 0 ' + qrcodesize + " " + qrcodesize + '"';
        const width = !opts.width ? "" : 'width="' + opts.width + '" height="' + opts.width + '" ';
        const svgTag = '<svg xmlns="http://www.w3.org/2000/svg" ' + width + viewBox + ' shape-rendering="crispEdges">' + bg + path + "</svg>\n";
        if (typeof cb === "function") {
          cb(null, svgTag);
        }
        return svgTag;
      };
    }
  });

  // node_modules/qrcode/lib/browser.js
  var require_browser = __commonJS({
    "node_modules/qrcode/lib/browser.js"(exports) {
      var canPromise = require_can_promise();
      var QRCode2 = require_qrcode();
      var CanvasRenderer = require_canvas();
      var SvgRenderer = require_svg_tag();
      function renderCanvas(renderFunc, canvas, text, opts, cb) {
        const args = [].slice.call(arguments, 1);
        const argsNum = args.length;
        const isLastArgCb = typeof args[argsNum - 1] === "function";
        if (!isLastArgCb && !canPromise()) {
          throw new Error("Callback required as last argument");
        }
        if (isLastArgCb) {
          if (argsNum < 2) {
            throw new Error("Too few arguments provided");
          }
          if (argsNum === 2) {
            cb = text;
            text = canvas;
            canvas = opts = void 0;
          } else if (argsNum === 3) {
            if (canvas.getContext && typeof cb === "undefined") {
              cb = opts;
              opts = void 0;
            } else {
              cb = opts;
              opts = text;
              text = canvas;
              canvas = void 0;
            }
          }
        } else {
          if (argsNum < 1) {
            throw new Error("Too few arguments provided");
          }
          if (argsNum === 1) {
            text = canvas;
            canvas = opts = void 0;
          } else if (argsNum === 2 && !canvas.getContext) {
            opts = text;
            text = canvas;
            canvas = void 0;
          }
          return new Promise(function(resolve, reject) {
            try {
              const data = QRCode2.create(text, opts);
              resolve(renderFunc(data, canvas, opts));
            } catch (e) {
              reject(e);
            }
          });
        }
        try {
          const data = QRCode2.create(text, opts);
          cb(null, renderFunc(data, canvas, opts));
        } catch (e) {
          cb(e);
        }
      }
      exports.create = QRCode2.create;
      exports.toCanvas = renderCanvas.bind(null, CanvasRenderer.render);
      exports.toDataURL = renderCanvas.bind(null, CanvasRenderer.renderToDataURL);
      exports.toString = renderCanvas.bind(null, function(data, _, opts) {
        return SvgRenderer.render(data, opts);
      });
    }
  });

  // src/client/funds.ts
  var import_qrcode = __toESM(require_browser());

  // src/shared/students.ts
  var GEB_STUDENTS = [
    { regNo: "202551211006", name: "Prapti Rani Biswas" },
    { regNo: "202551211009", name: "Mohammad Rajabul Islam Shapneel" },
    { regNo: "202551211013", name: "Jihad Hasan" },
    { regNo: "202551211015", name: "Md. Naeem Ahmed" },
    { regNo: "202551211016", name: "Abeer Anzum" },
    { regNo: "202551211018", name: "Md. Akhiruzzaman Bosunia" },
    { regNo: "202551211020", name: "Md. Azharul Islam" },
    { regNo: "202551211021", name: "Kazi Shamsul Alam" },
    { regNo: "202551211022", name: "Dhrupadi Talukder" },
    { regNo: "202551211026", name: "Ashis Das" },
    { regNo: "202551211027", name: "Md. Shihab Hossain" },
    { regNo: "202551211029", name: "Promit Gop Ratul" },
    { regNo: "202551211030", name: "Rehnuma Tabassum Progga" },
    { regNo: "202551211031", name: "Irfan Ahmed Joy" },
    { regNo: "202551211038", name: "Md Nur Shafi" },
    { regNo: "202551211039", name: "Anan Islam" },
    { regNo: "202551211042", name: "Md. Tanvir Ahmed" },
    { regNo: "202551211043", name: "Rudro Proshad Chowdhury" },
    { regNo: "202551211044", name: "Fawzia Maliha Tiyaba" },
    { regNo: "202551211045", name: "Shahriar Sifat Rahman Khan" },
    { regNo: "202551211046", name: "Choity Rani Paul" },
    { regNo: "202551211047", name: "Jeba Tahsin" },
    { regNo: "202551211048", name: "Md. Sorwar Jahan" },
    { regNo: "202551211049", name: "Mohammad Nehal Alam" },
    { regNo: "202551211050", name: "Nousheen Tarannum Choudhury" },
    { regNo: "202551211051", name: "Shanto Das" },
    { regNo: "202551211052", name: "Sreeya Almik Tonu" },
    { regNo: "202551211054", name: "Prapa Bhuiyan" },
    { regNo: "202551211055", name: "Ankur Roy" },
    { regNo: "202551211056", name: "Md. Golam Kibria" },
    { regNo: "2024431046", name: "Biswajit Panday" },
    { regNo: "2023431043", name: "Jannatul Ferdaous" }
  ];

  // src/client/funds.ts
  var EXPENSE_CATEGORIES = [
    "\u098F\u0995\u09BE\u09A1\u09C7\u09AE\u09BF\u0995 \u0993 \u09B2\u09CD\u09AF\u09BE\u09AC",
    "\u0987\u09AD\u09C7\u09A8\u09CD\u099F \u0993 \u09AA\u09CD\u09B0\u09CB\u0997\u09CD\u09B0\u09BE\u09AE",
    "\u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F\u09BF\u0982 \u0993 \u09B8\u09CD\u099F\u09C7\u09B6\u09A8\u09BE\u09B0\u09BF",
    "\u0986\u09AA\u09CD\u09AF\u09BE\u09DF\u09A8",
    "\u099A\u09BF\u0995\u09BF\u09CE\u09B8\u09BE \u0993 \u099C\u09B0\u09C1\u09B0\u09BF",
    "\u0985\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09AF"
  ];
  var METHODS = ["bKash", "Nagad", "Cash", "Rocket", "Bank"];
  var DEFAULT_CONFIG = {
    fundTitle: "GEB 22nd Batch Fund",
    semesterLabel: "2025\u20132026 \xB7 1st Year 2nd Semester",
    totalBatchTarget: 0,
    targetPerStudent: 0,
    bkashNumber: "01585530833",
    bkashType: "Personal",
    bkashQrUrl: "",
    nagadNumber: "01585530833",
    nagadType: "Personal",
    nagadQrUrl: "",
    paymentNote: "\u099F\u09BE\u0995\u09BE \u09AA\u09BE\u09A0\u09BE\u09A8\u09CB\u09B0 \u09B8\u09AE\u09AF\u09BC \u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09A8\u09CD\u09B8\u09C7 \u0986\u09AA\u09A8\u09BE\u09B0 \u09A8\u09BE\u09AE \u0993 \u09B0\u09C7\u099C\u09BF\u09B8\u09CD\u099F\u09CD\u09B0\u09C7\u09B6\u09A8 \u09A8\u09AE\u09CD\u09AC\u09B0 \u09B2\u09BF\u0996\u09C1\u09A8\u0964"
  };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c] || c);
  }
  function fmtTaka(n) {
    const num = Math.round(Number(n) || 0);
    const abs = Math.abs(num).toLocaleString("en-US");
    return num < 0 ? `-\u09F3 ${abs}` : `\u09F3 ${abs}`;
  }
  function todayIso() {
    return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  }
  function toast(msg) {
    const fn = window.__gebToast;
    if (typeof fn === "function") fn(msg);
  }
  function readAsBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(new Error("\u09AB\u09BE\u0987\u09B2 \u09AA\u09DC\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF"));
      r.readAsDataURL(file);
    });
  }
  function initBatchFunds() {
    const mountEl = document.getElementById("fundsMount");
    if (!mountEl) return;
    const mount = mountEl;
    let activeTab = "students";
    let statusFilter = "all";
    let studentQuery = "";
    let studentSort = "reg";
    let expenseQuery = "";
    let expenseCatFilter = "all";
    let modal = null;
    let busy = false;
    const qrSvgCache = /* @__PURE__ */ new Map();
    function getAdminBridge() {
      return window.__gebAdmin || null;
    }
    function getAdminToken() {
      const bridge = getAdminBridge();
      if (bridge && typeof bridge.getToken === "function") return bridge.getToken() || "";
      try {
        return sessionStorage.getItem("geb_admin_token_v1") || "";
      } catch {
        return "";
      }
    }
    function isAdmin() {
      return Boolean(getAdminToken());
    }
    function getFundsData() {
      const raw = window.GEB_D?.funds || {};
      return {
        config: { ...DEFAULT_CONFIG, ...raw.config || {} },
        contributions: Array.isArray(raw.contributions) ? raw.contributions : [],
        expenses: Array.isArray(raw.expenses) ? raw.expenses : []
      };
    }
    function refreshAppData(nextData) {
      if (!nextData) return;
      const bridge = getAdminBridge();
      if (bridge && typeof bridge.refreshData === "function") {
        bridge.refreshData(nextData);
      } else if (window.GEBShell?.refreshData) {
        window.GEBShell.refreshData(nextData);
      }
    }
    async function api(url, opts = {}) {
      const tok = getAdminToken();
      const headers = {
        "Content-Type": "application/json",
        ...opts.headers || {}
      };
      if (tok) headers.Authorization = `Bearer ${tok}`;
      const res = await fetch(url, { ...opts, headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401 && url !== "/api/admin/login") {
          const bridge = getAdminBridge();
          if (bridge?.setSession) bridge.setSession("", "", "password");
        }
        throw new Error(json.error || "\u0985\u09A8\u09C1\u09B0\u09CB\u09A7 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u09B9\u09DF\u09A8\u09BF");
      }
      return json;
    }
    async function ensureQrSvg(value) {
      const key = value.trim();
      if (!key) return "";
      if (qrSvgCache.has(key)) return qrSvgCache.get(key) || "";
      try {
        const svg = await import_qrcode.default.toString(key, {
          type: "svg",
          margin: 1,
          width: 240,
          errorCorrectionLevel: "M",
          color: { dark: "#0F172A", light: "#FFFFFF" }
        });
        qrSvgCache.set(key, svg);
        return svg;
      } catch {
        return "";
      }
    }
    function computeSummary(funds) {
      const perStudentCfg = Math.max(0, Math.round(Number(funds.config.targetPerStudent) || 0));
      const batchTotalCfg = Math.max(0, Math.round(Number(funds.config.totalBatchTarget) || 0));
      const byReg = /* @__PURE__ */ new Map();
      for (const c of funds.contributions) {
        const arr = byReg.get(c.regNo) || [];
        arr.push(c);
        byReg.set(c.regNo, arr);
      }
      const rosterKnown = new Set(GEB_STUDENTS.map((s) => s.regNo));
      const extraStudents = [];
      for (const [regNo, list] of byReg.entries()) {
        if (!rosterKnown.has(regNo) && list[0]) {
          extraStudents.push({ regNo, name: list[0].studentName });
        }
      }
      const rosterList = [...GEB_STUDENTS, ...extraStudents];
      const studentCount = rosterList.length || 32;
      const hasTarget = perStudentCfg > 0 || batchTotalCfg > 0;
      const target = hasTarget ? perStudentCfg > 0 ? perStudentCfg : Math.ceil(batchTotalCfg / studentCount) : 0;
      const totalTarget = hasTarget ? batchTotalCfg > 0 ? batchTotalCfg : target * studentCount : 0;
      const students = rosterList.map((s) => {
        const entries = (byReg.get(s.regNo) || []).slice().sort((a, b) => String(b.paidDate).localeCompare(String(a.paidDate)));
        const paid = entries.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
        const due = hasTarget ? Math.max(0, target - paid) : 0;
        const status = !hasTarget ? paid > 0 ? "paid" : "none" : paid >= target ? "paid" : paid > 0 ? "partial" : "due";
        const lastEntry = entries[0] || null;
        return {
          regNo: s.regNo,
          name: s.name,
          paid,
          due,
          status,
          entries,
          lastMethod: lastEntry ? lastEntry.method : "",
          lastDate: lastEntry ? lastEntry.paidDate : ""
        };
      });
      const totalCollected = funds.contributions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
      const totalSpent = funds.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const balance = totalCollected - totalSpent;
      const depositedCount = students.filter((s) => s.paid > 0).length;
      const paidCount = students.filter((s) => s.status === "paid").length;
      const partialCount = students.filter((s) => s.status === "partial").length;
      const dueCount = students.filter((s) => s.status === "due").length;
      const noneCount = students.filter((s) => s.status === "none").length;
      const totalPendingDue = hasTarget ? students.reduce((s, st) => s + st.due, 0) : 0;
      const pct = hasTarget && totalTarget > 0 ? Math.min(100, Math.round(totalCollected / totalTarget * 100)) : 0;
      return {
        students,
        totalCollected,
        totalSpent,
        balance,
        depositedCount,
        paidCount,
        partialCount,
        dueCount,
        noneCount,
        totalTarget,
        totalPendingDue,
        pct,
        target,
        hasTarget
      };
    }
    function renderQrMarkup(label, gateway, num, accountType, customQrUrl, paymentNote) {
      const cleanNum = num.trim();
      const hasCustom = Boolean(customQrUrl.trim());
      const hasAutoQr = Boolean(cleanNum);
      const svg = hasAutoQr && !hasCustom ? qrSvgCache.get(cleanNum) || "" : "";
      const qrVisual = hasCustom ? `<button type="button" class="fn-qr-box" data-zoom-qr="${gateway}" aria-label="${esc(label)} QR \u09AC\u09DC \u0995\u09B0\u09C7 \u09A6\u09C7\u0996\u09C1\u09A8">
          <img src="${esc(customQrUrl)}" alt="${esc(label)} QR Code">
        </button>` : hasAutoQr ? `<button type="button" class="fn-qr-box" data-zoom-qr="${gateway}" aria-label="${esc(label)} QR \u09AC\u09DC \u0995\u09B0\u09C7 \u09A6\u09C7\u0996\u09C1\u09A8">
            ${svg || `<span style="font:600 11px var(--f-mono);color:#475569">QR\u2026</span>`}
          </button>` : `<div class="fn-qr-empty">\u09A8\u09AE\u09CD\u09AC\u09B0 \u09AF\u09CB\u0997 \u0995\u09B0\u09B2\u09C7 \u09B8\u09CD\u0995\u09CD\u09AF\u09BE\u09A8\u09AF\u09CB\u0997\u09CD\u09AF QR \u09A4\u09C8\u09B0\u09BF \u09B9\u09AC\u09C7</div>`;
      return `<div class="fn-pay-card">
      <div class="fn-pay-head">
        <div class="fn-brand">
          <span class="fn-brand-mark ${gateway}">${gateway === "bkash" ? "bK" : "Ng"}</span>
          <div>
            <b>${esc(label)}</b>
            <small>${esc(accountType || "Personal")} Account</small>
          </div>
        </div>
        ${cleanNum ? `<span class="fn-reg">${esc(accountType || "Personal")}</span>` : ""}
      </div>
      <div class="fn-pay-body">
        ${qrVisual}
        <div class="fn-pay-info">
          <div class="fn-pay-num">${cleanNum ? esc(cleanNum) : '<span style="color:var(--muted);font-size:14px">\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u09A8\u09AE\u09CD\u09AC\u09B0 \u098F\u0996\u09A8\u09CB \u09B8\u09C7\u099F \u0995\u09B0\u09C7\u09A8\u09A8\u09BF</span>'}</div>
          <p class="fn-pay-note">${esc(paymentNote)}</p>
          <div class="fn-pay-btns">
            ${cleanNum ? `<button type="button" class="btn ghost sm" data-copy-num="${esc(cleanNum)}">\u09A8\u09AE\u09CD\u09AC\u09B0 \u0995\u09AA\u09BF</button>` : ""}
            ${hasCustom || hasAutoQr ? `<button type="button" class="btn ghost sm" data-zoom-qr="${gateway}">QR \u09AC\u09DC \u0995\u09B0\u09C1\u09A8</button>` : ""}
          </div>
        </div>
      </div>
    </div>`;
    }
    function renderStudentsTab(_funds, summary, admin) {
      const showDue = summary.hasTarget;
      if (!showDue && (statusFilter === "partial" || statusFilter === "due")) statusFilter = "all";
      if (showDue && statusFilter === "none") statusFilter = "all";
      if (!showDue && studentSort === "due_desc") studentSort = "reg";
      const q = studentQuery.trim().toLowerCase();
      let list = summary.students.filter((st) => {
        if (statusFilter !== "all" && st.status !== statusFilter) return false;
        if (!q) return true;
        return st.name.toLowerCase().includes(q) || st.regNo.toLowerCase().includes(q);
      });
      list = list.slice().sort((a, b) => {
        if (studentSort === "paid_desc") return b.paid - a.paid || a.regNo.localeCompare(b.regNo);
        if (studentSort === "due_desc" && showDue) return b.due - a.due || a.regNo.localeCompare(b.regNo);
        if (studentSort === "name") return a.name.localeCompare(b.name);
        return a.regNo.localeCompare(b.regNo);
      });
      const statusBadge = (s) => {
        if (!showDue) {
          return s === "paid" ? `<span class="fn-status paid">\u099C\u09AE\u09BE \u09B9\u09DF\u09C7\u099B\u09C7 \xB7 Paid</span>` : `<span class="fn-status" style="background:var(--card2);color:var(--muted)">\u099C\u09AE\u09BE \u09A8\u09C7\u0987</span>`;
        }
        if (s === "paid") return `<span class="fn-status paid">\u09AA\u09B0\u09BF\u09B6\u09CB\u09A7\u09BF\u09A4 \xB7 Paid</span>`;
        if (s === "partial") return `<span class="fn-status partial">\u0986\u0982\u09B6\u09BF\u0995 \xB7 Partial</span>`;
        return `<span class="fn-status due">\u09AC\u09BE\u0995\u09BF \xB7 Due</span>`;
      };
      const filterHtml = showDue ? `<button type="button" data-st-filter="all" class="${statusFilter === "all" ? "on" : ""}">\u09B8\u09AC\u09BE\u0987 (${summary.students.length})</button>
         <button type="button" data-st-filter="paid" class="${statusFilter === "paid" ? "on" : ""}">\u09AA\u09B0\u09BF\u09B6\u09CB\u09A7\u09BF\u09A4 (${summary.paidCount})</button>
         <button type="button" data-st-filter="partial" class="${statusFilter === "partial" ? "on" : ""}">\u0986\u0982\u09B6\u09BF\u0995 (${summary.partialCount})</button>
         <button type="button" data-st-filter="due" class="${statusFilter === "due" ? "on" : ""}">\u09AC\u09BE\u0995\u09BF (${summary.dueCount})</button>` : `<button type="button" data-st-filter="all" class="${statusFilter === "all" ? "on" : ""}">\u09B8\u09AC\u09BE\u0987 (${summary.students.length})</button>
         <button type="button" data-st-filter="paid" class="${statusFilter === "paid" ? "on" : ""}">\u099C\u09AE\u09BE \u09B9\u09DF\u09C7\u099B\u09C7 (${summary.depositedCount})</button>
         <button type="button" data-st-filter="none" class="${statusFilter === "none" ? "on" : ""}">\u099C\u09AE\u09BE \u09A8\u09C7\u0987 (${summary.noneCount})</button>`;
      const colSpan = showDue ? 8 : 7;
      return `<div class="fn-toolbar">
        <div class="fn-toolbar-left">
          <input type="search" class="fld fn-search" id="fnStuSearch" value="${esc(studentQuery)}" placeholder="\u09A8\u09BE\u09AE \u09AC\u09BE \u09B0\u09C7\u099C\u09BF. \u09A8\u09AE\u09CD\u09AC\u09B0 \u09A6\u09BF\u09DF\u09C7 \u0996\u09C1\u0981\u099C\u09C1\u09A8\u2026">
          <div class="fn-filter-grp" role="group" aria-label="\u099C\u09AE\u09BE\u09B0 \u0985\u09AC\u09B8\u09CD\u09A5\u09BE \u09AB\u09BF\u09B2\u09CD\u099F\u09BE\u09B0">
            ${filterHtml}
          </div>
        </div>
        <div class="frow">
          <select class="fld" id="fnStuSort" aria-label="\u09B8\u09BE\u099C\u09BE\u09A8\u09CB\u09B0 \u09A7\u09B0\u09A8">
            <option value="reg"${studentSort === "reg" ? " selected" : ""}>\u09B8\u09BE\u099C\u09BE\u09A8: Reg. No.</option>
            <option value="paid_desc"${studentSort === "paid_desc" ? " selected" : ""}>\u09B8\u09BE\u099C\u09BE\u09A8: \u09AC\u09C7\u09B6\u09BF \u099C\u09AE\u09BE</option>
            ${showDue ? `<option value="due_desc"${studentSort === "due_desc" ? " selected" : ""}>\u09B8\u09BE\u099C\u09BE\u09A8: \u09AC\u09C7\u09B6\u09BF \u09AC\u09BE\u0995\u09BF</option>` : ""}
            <option value="name"${studentSort === "name" ? " selected" : ""}>\u09B8\u09BE\u099C\u09BE\u09A8: \u09A8\u09BE\u09AE (A\u2013Z)</option>
          </select>
          <button type="button" class="btn ghost sm" id="fnCsvBtn">CSV \u09A1\u09BE\u0989\u09A8\u09B2\u09CB\u09A1</button>
        </div>
      </div>
      <div class="fn-table-wrap">
        <table class="fn-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Reg. No.</th>
              <th>\u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0\u09B0 \u09A8\u09BE\u09AE</th>
              <th class="num">\u099C\u09AE\u09BE (Paid)</th>
              ${showDue ? '<th class="num">\u09AC\u09BE\u0995\u09BF (Due)</th>' : ""}
              <th>\u09AE\u09BE\u09A7\u09CD\u09AF\u09AE \u0993 \u09A4\u09BE\u09B0\u09BF\u0996</th>
              <th>\u0985\u09AC\u09B8\u09CD\u09A5\u09BE</th>
              <th style="text-align:right">\u0985\u09CD\u09AF\u09BE\u0995\u09B6\u09A8</th>
            </tr>
          </thead>
          <tbody>
            ${list.length ? list.map(
        (st, i) => `<tr>
                  <td class="fn-reg">${String(i + 1).padStart(2, "0")}</td>
                  <td class="fn-reg">${esc(st.regNo)}</td>
                  <td>
                    <span class="fn-stu-name">${esc(st.name)}</span>
                    ${st.entries.length > 1 ? `<span class="fn-sub-meta">${st.entries.length} \u0995\u09BF\u09B8\u09CD\u09A4\u09BF\u09A4\u09C7 \u099C\u09AE\u09BE</span>` : ""}
                  </td>
                  <td class="num"><b>${fmtTaka(st.paid)}</b></td>
                  ${showDue ? `<td class="num">${st.due > 0 ? fmtTaka(st.due) : "\u09F3 0"}</td>` : ""}
                  <td>${st.lastMethod ? `${esc(st.lastMethod)} \xB7 <span class="fn-reg">${esc(st.lastDate)}</span>` : '<span class="fn-reg">\u2014</span>'}</td>
                  <td>${statusBadge(st.status)}</td>
                  <td>
                    <div class="fn-row-acts">
                      <button type="button" class="btn ghost sm" data-view-stu="${esc(st.regNo)}">${st.entries.length ? "\u09B9\u09BF\u09B8\u09BE\u09AC" : "\u09AC\u09BF\u09B8\u09CD\u09A4\u09BE\u09B0\u09BF\u09A4"}</button>
                      ${admin ? `<button type="button" class="btn pri sm" data-quick-pay="${esc(st.regNo)}">+ \u099C\u09AE\u09BE</button>` : ""}
                    </div>
                  </td>
                </tr>`
      ).join("") : `<tr><td colspan="${colSpan}" style="text-align:center;padding:28px;color:var(--muted)">\u09AB\u09BF\u09B2\u09CD\u099F\u09BE\u09B0 \u0985\u09A8\u09C1\u09AF\u09BE\u09DF\u09C0 \u0995\u09CB\u09A8\u09CB \u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964</td></tr>`}
          </tbody>
        </table>
      </div>`;
    }
    function renderExpensesTab(funds, summary, admin) {
      const q = expenseQuery.trim().toLowerCase();
      const catTotals = /* @__PURE__ */ new Map();
      for (const e of funds.expenses) {
        catTotals.set(e.category || "\u0985\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09AF", (catTotals.get(e.category || "\u0985\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09AF") || 0) + (Number(e.amount) || 0));
      }
      const filtered = funds.expenses.filter((e) => {
        if (expenseCatFilter !== "all" && e.category !== expenseCatFilter) return false;
        if (!q) return true;
        return e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || e.spentBy.toLowerCase().includes(q) || e.note.toLowerCase().includes(q);
      }).sort((a, b) => String(b.spentDate).localeCompare(String(a.spentDate)));
      const catEntries = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1]);
      return `${catEntries.length ? `<div class="fn-cat-grid">
            ${catEntries.map(([cat, amt]) => {
        const p = summary.totalSpent > 0 ? Math.round(amt / summary.totalSpent * 100) : 0;
        return `<div class="fn-cat-item">
                  <div class="fn-cat-top"><b>${esc(cat)}</b><span>${fmtTaka(amt)} (${p}%)</span></div>
                  <div class="fn-prog"><div class="fn-prog-fill" style="width:${p}%"></div></div>
                </div>`;
      }).join("")}
          </div>` : ""}
    <div class="fn-toolbar">
      <div class="fn-toolbar-left">
        <input type="search" class="fld fn-search" id="fnExpSearch" value="${esc(expenseQuery)}" placeholder="\u0995\u09CB\u09A8 \u0995\u09BE\u099C\u09C7 \u0996\u09B0\u099A \u0996\u09C1\u0981\u099C\u09C1\u09A8\u2026">
        <select class="fld" id="fnExpCat" aria-label="\u0996\u09B0\u099A\u09C7\u09B0 \u0996\u09BE\u09A4">
          <option value="all"${expenseCatFilter === "all" ? " selected" : ""}>\u09B8\u09AC \u0996\u09BE\u09A4 (${funds.expenses.length})</option>
          ${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}"${expenseCatFilter === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
      </div>
      ${admin ? `<button type="button" class="btn pri sm" id="fnAddExpInline">+ \u09A8\u09A4\u09C1\u09A8 \u0996\u09B0\u099A \u09AF\u09CB\u0997</button>` : ""}
    </div>
    ${filtered.length ? `<div class="fn-table-wrap">
            <table class="fn-table">
              <thead>
                <tr>
                  <th>\u09A4\u09BE\u09B0\u09BF\u0996</th>
                  <th>\u0995\u09CB\u09A8 \u0995\u09BE\u099C\u09C7 \u0996\u09B0\u099A (Purpose)</th>
                  <th>\u0996\u09BE\u09A4</th>
                  <th>\u09A6\u09BE\u09DF\u09BF\u09A4\u09CD\u09AC\u09B6\u09C0\u09B2</th>
                  <th class="num">\u09AA\u09B0\u09BF\u09AE\u09BE\u09A3</th>
                  <th>\u09AD\u09BE\u0989\u099A\u09BE\u09B0</th>
                  ${admin ? '<th style="text-align:right">\u0985\u09CD\u09AF\u09BE\u0995\u09B6\u09A8</th>' : ""}
                </tr>
              </thead>
              <tbody>
                ${filtered.map(
        (e) => `<tr>
                  <td class="fn-reg">${esc(e.spentDate)}</td>
                  <td>
                    <span class="fn-stu-name">${esc(e.title)}</span>
                    ${e.note ? `<span class="fn-sub-meta">${esc(e.note)}</span>` : ""}
                  </td>
                  <td>${esc(e.category)}</td>
                  <td>${e.spentBy ? esc(e.spentBy) : '<span class="fn-reg">\u2014</span>'}</td>
                  <td class="num"><b>${fmtTaka(e.amount)}</b></td>
                  <td>${e.receiptUrl ? `<a class="btn ghost sm" href="${esc(e.receiptUrl)}" target="_blank" rel="noopener">\u09B0\u09B8\u09BF\u09A6</a>` : '<span class="fn-reg">\u2014</span>'}</td>
                  ${admin ? `<td>
                          <div class="fn-row-acts">
                            <button type="button" class="btn ghost sm" data-edit-exp="${esc(e.id)}">\u098F\u09A1\u09BF\u099F</button>
                            <button type="button" class="btn ghost sm" data-del-exp="${esc(e.id)}">\u09AE\u09C1\u099B\u09C1\u09A8</button>
                          </div>
                        </td>` : ""}
                </tr>`
      ).join("")}
              </tbody>
            </table>
          </div>` : `<div class="empty-state">
            <b>\u098F\u0996\u09A8\u09CB \u0995\u09CB\u09A8\u09CB \u0996\u09B0\u099A\u09C7\u09B0 \u09B9\u09BF\u09B8\u09BE\u09AC \u09AF\u09CB\u0997 \u0995\u09B0\u09BE \u09B9\u09DF\u09A8\u09BF</b>
            <span>\u09AC\u09CD\u09AF\u09BE\u099A \u09AB\u09BE\u09A8\u09CD\u09A1 \u09A5\u09C7\u0995\u09C7 \u0995\u09CB\u09A8\u09CB \u0996\u09B0\u099A \u09B9\u09B2\u09C7 \u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u098F\u0996\u09BE\u09A8\u09C7 \u09A4\u09BE\u09B0\u09BF\u0996, \u0996\u09BE\u09A4 \u0993 \u09B0\u09B8\u09BF\u09A6\u09B8\u09B9 \u09AF\u09C1\u0995\u09CD\u09A4 \u0995\u09B0\u09AC\u09C7\u09A8\u0964</span>
            ${admin ? `<button type="button" class="btn pri sm" id="fnAddExpEmpty" style="margin-top:8px">+ \u09AA\u09CD\u09B0\u09A5\u09AE \u0996\u09B0\u099A \u09AF\u09CB\u0997 \u0995\u09B0\u09C1\u09A8</button>` : ""}
          </div>`}`;
    }
    function renderActivityTab(funds) {
      const items = [
        ...funds.contributions.map((c) => ({
          kind: "in",
          id: c.id,
          date: c.paidDate,
          title: `${c.studentName} (${c.regNo})`,
          meta: `${c.method}${c.trxId ? ` \xB7 Trx: ${c.trxId}` : ""}${c.note ? ` \xB7 ${c.note}` : ""}`,
          amount: Number(c.amount) || 0
        })),
        ...funds.expenses.map((e) => ({
          kind: "out",
          id: e.id,
          date: e.spentDate,
          title: e.title,
          meta: `${e.category}${e.spentBy ? ` \xB7 ${e.spentBy}` : ""}${e.note ? ` \xB7 ${e.note}` : ""}`,
          amount: Number(e.amount) || 0
        }))
      ].sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (!items.length) {
        return `<div class="empty-state">
        <b>\u098F\u0996\u09A8\u09CB \u0995\u09CB\u09A8\u09CB \u09B2\u09C7\u09A8\u09A6\u09C7\u09A8 \u09B0\u09C7\u0995\u09B0\u09CD\u09A1 \u09B9\u09DF\u09A8\u09BF</b>
        <span>\u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0\u09A6\u09C7\u09B0 \u099C\u09AE\u09BE \u09AC\u09BE \u0996\u09B0\u099A\u09C7\u09B0 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09AF\u09CB\u0997 \u09B9\u09B2\u09C7 \u098F\u0996\u09BE\u09A8\u09C7 \u09B8\u09AE\u09DF\u09BE\u09A8\u09C1\u0995\u09CD\u09B0\u09AE\u09BF\u0995 \u09B9\u09BF\u09B8\u09BE\u09AC \u09A6\u09C7\u0996\u09BE \u09AF\u09BE\u09AC\u09C7\u0964</span>
      </div>`;
      }
      return `<ul class="fn-act-list">
      ${items.map(
        (it) => `<li class="fn-act-item">
          <div class="fn-act-main">
            <b>${esc(it.title)}</b>
            <small>${esc(it.date)} \xB7 ${it.kind === "in" ? "\u099C\u09AE\u09BE" : "\u0996\u09B0\u099A"} \xB7 ${esc(it.meta)}</small>
          </div>
          <div class="fn-act-amt ${it.kind}">${it.kind === "in" ? "+" : "\u2212"} ${fmtTaka(it.amount)}</div>
        </li>`
      ).join("")}
    </ul>`;
    }
    function renderModal(funds, summary, admin) {
      if (!modal) return "";
      if (modal.type === "login") {
        return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u09B2\u0997\u0987\u09A8">
        <div class="fn-modal sm">
          <div class="fn-modal-hd">
            <h3>\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u09B2\u0997\u0987\u09A8 (Batch Funds)</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8">\xD7</button>
          </div>
          <p class="fn-pay-note">\u09AC\u09CD\u09AF\u09BE\u099A \u09AB\u09BE\u09A8\u09CD\u09A1\u09C7\u09B0 \u099C\u09AE\u09BE, \u0996\u09B0\u099A \u098F\u09AC\u0982 bKash/Nagad QR \u09B6\u09C1\u09A7\u09C1\u09AE\u09BE\u09A4\u09CD\u09B0 \u0985\u09A8\u09C1\u09AE\u09CB\u09A6\u09BF\u09A4 \u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u09AA\u09B0\u09BF\u09AC\u09B0\u09CD\u09A4\u09A8 \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC\u09C7\u09A8\u0964</p>
          <form id="fnLoginForm" class="fn-form">
            <label class="fn-field"><span>\u0987\u0989\u099C\u09BE\u09B0\u09A8\u09C7\u09AE</span><input class="fld" id="fnLoginUser" type="text" placeholder="admin" required></label>
            <label class="fn-field"><span>\u09AA\u09BE\u09B8\u0993\u09AF\u09BC\u09BE\u09B0\u09CD\u09A1</span><input class="fld" id="fnLoginPass" type="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" required></label>
            ${modal.error ? `<p class="fn-err">${esc(modal.error)}</p>` : ""}
            <div class="frow">
              <button type="submit" class="btn pri"${busy ? " disabled" : ""}>${busy ? "\u09AF\u09BE\u099A\u09BE\u0987 \u09B9\u099A\u09CD\u099B\u09C7\u2026" : "\u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8"}</button>
              <button type="button" class="btn ghost" id="fnGoogleLogin"${busy ? " disabled" : ""}>Google \u09A6\u09BF\u09DF\u09C7 \u09B2\u0997\u0987\u09A8</button>
            </div>
          </form>
        </div>
      </div>`;
      }
      if (modal.type === "qr") {
        const svg = modal.qrUrl ? "" : qrSvgCache.get(modal.number.trim()) || "";
        const label = modal.gateway === "bkash" ? "bKash" : "Nagad";
        return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="${label} QR">
        <div class="fn-modal sm">
          <div class="fn-modal-hd">
            <h3>${label} (${esc(modal.accountType)}) QR \u0995\u09CB\u09A1</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8">\xD7</button>
          </div>
          <div class="fn-qr-zoom-stage">
            ${modal.qrUrl ? `<img src="${esc(modal.qrUrl)}" alt="${label} QR">` : svg}
          </div>
          <div style="text-align:center">
            <div class="fn-pay-num">${esc(modal.number || "")}</div>
            <p class="fn-pay-note" style="margin-top:4px">${esc(funds.config.paymentNote)}</p>
          </div>
          <div class="frow" style="justify-content:center">
            ${modal.number ? `<button type="button" class="btn pri sm" data-copy-num="${esc(modal.number)}">\u09A8\u09AE\u09CD\u09AC\u09B0 \u0995\u09AA\u09BF \u0995\u09B0\u09C1\u09A8</button>` : ""}
            <button type="button" class="btn ghost sm" data-close-modal>\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8</button>
          </div>
        </div>
      </div>`;
      }
      if (modal.type === "deposit") {
        const ed = modal.edit;
        const defaultReg = ed?.regNo || modal.prefillRegNo || GEB_STUDENTS[0].regNo;
        const stu = summary.students.find((s) => s.regNo === defaultReg);
        const defaultAmt = ed ? ed.amount : stu && stu.due > 0 ? stu.due : summary.target || 500;
        return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="\u099C\u09AE\u09BE \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF">
        <div class="fn-modal">
          <div class="fn-modal-hd">
            <h3>${ed ? "\u099C\u09AE\u09BE\u09B0 \u09A4\u09A5\u09CD\u09AF \u09B8\u0982\u09B6\u09CB\u09A7\u09A8" : "\u09A8\u09A4\u09C1\u09A8 \u099F\u09BE\u0995\u09BE \u099C\u09AE\u09BE \u09AF\u09CB\u0997 \u0995\u09B0\u09C1\u09A8"}</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8">\xD7</button>
          </div>
          <form id="fnDepositForm" class="fn-form" data-edit-id="${esc(ed?.id || "")}">
            <label class="fn-field">
              <span>\u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8 *</span>
              <select class="fld" id="fnDepStudent" required>
                ${summary.students.map(
          (s) => `<option value="${esc(s.regNo)}::${esc(s.name)}"${s.regNo === defaultReg ? " selected" : ""}>${esc(s.regNo)} \u2014 ${esc(s.name)} (\u099C\u09AE\u09BE: \u09F3${s.paid})</option>`
        ).join("")}
              </select>
            </label>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>\u099C\u09AE\u09BE\u09B0 \u09AA\u09B0\u09BF\u09AE\u09BE\u09A3 (\u09F3) *</span>
                <input class="fld" id="fnDepAmount" type="number" min="1" step="1" value="${defaultAmt}" required>
              </label>
              <label class="fn-field">
                <span>\u09AE\u09BE\u09A7\u09CD\u09AF\u09AE (Method)</span>
                <select class="fld" id="fnDepMethod">
                  ${METHODS.map((m) => `<option value="${m}"${(ed?.method || "bKash") === m ? " selected" : ""}>${m}</option>`).join("")}
                </select>
              </label>
            </div>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>\u09A4\u09BE\u09B0\u09BF\u0996</span>
                <input class="fld" id="fnDepDate" type="date" value="${esc(ed?.paidDate || todayIso())}" required>
              </label>
              <label class="fn-field">
                <span>TrxID / \u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09A8\u09CD\u09B8 (\u0990\u099A\u09CD\u099B\u09BF\u0995)</span>
                <input class="fld" id="fnDepTrx" type="text" value="${esc(ed?.trxId || "")}" placeholder="\u09AF\u09C7\u09AE\u09A8: BGH7X92K1">
              </label>
            </div>
            <label class="fn-field">
              <span>\u09A8\u09CB\u099F (\u0990\u099A\u09CD\u099B\u09BF\u0995)</span>
              <input class="fld" id="fnDepNote" type="text" value="${esc(ed?.note || "")}" placeholder="\u09AF\u09C7\u09AE\u09A8: \u09E7\u09AE \u0995\u09BF\u09B8\u09CD\u09A4\u09BF \u09AC\u09BE \u09B2\u09CD\u09AF\u09BE\u09AC \u09AB\u09BF">
            </label>
            <div class="frow">
              <button type="submit" class="btn pri"${busy ? " disabled" : ""}>${busy ? "\u09B8\u09C7\u09AD \u09B9\u099A\u09CD\u099B\u09C7\u2026" : ed ? "\u0986\u09AA\u09A1\u09C7\u099F \u0995\u09B0\u09C1\u09A8" : "\u099C\u09AE\u09BE \u09B8\u09C7\u09AD \u0995\u09B0\u09C1\u09A8"}</button>
              <button type="button" class="btn ghost" data-close-modal>\u09AC\u09BE\u09A4\u09BF\u09B2</button>
            </div>
          </form>
        </div>
      </div>`;
      }
      if (modal.type === "expense") {
        const ed = modal.edit;
        return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="\u0996\u09B0\u099A \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF">
        <div class="fn-modal">
          <div class="fn-modal-hd">
            <h3>${ed ? "\u0996\u09B0\u099A\u09C7\u09B0 \u09A4\u09A5\u09CD\u09AF \u09B8\u0982\u09B6\u09CB\u09A7\u09A8" : "\u09A8\u09A4\u09C1\u09A8 \u0996\u09B0\u099A \u09AF\u09CB\u0997 \u0995\u09B0\u09C1\u09A8"}</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8">\xD7</button>
          </div>
          <form id="fnExpenseForm" class="fn-form" data-edit-id="${esc(ed?.id || "")}">
            <label class="fn-field">
              <span>\u0995\u09CB\u09A8 \u0995\u09BE\u099C\u09C7 \u0996\u09B0\u099A \u09B9\u09DF\u09C7\u099B\u09C7 *</span>
              <input class="fld" id="fnExpTitle" type="text" value="${esc(ed?.title || "")}" placeholder="\u09AF\u09C7\u09AE\u09A8: Biochemistry Lab Manual Print (32 copies)" required>
            </label>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>\u0996\u09BE\u09A4 (Category)</span>
                <select class="fld" id="fnExpCatInput">
                  ${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}"${(ed?.category || EXPENSE_CATEGORIES[0]) === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
                </select>
              </label>
              <label class="fn-field">
                <span>\u0996\u09B0\u099A\u09C7\u09B0 \u09AA\u09B0\u09BF\u09AE\u09BE\u09A3 (\u09F3) *</span>
                <input class="fld" id="fnExpAmt" type="number" min="1" step="1" value="${ed?.amount || ""}" placeholder="500" required>
              </label>
            </div>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>\u09A4\u09BE\u09B0\u09BF\u0996</span>
                <input class="fld" id="fnExpDate" type="date" value="${esc(ed?.spentDate || todayIso())}" required>
              </label>
              <label class="fn-field">
                <span>\u0996\u09B0\u099A \u0995\u09B0\u09C7\u099B\u09C7\u09A8 (\u0990\u099A\u09CD\u099B\u09BF\u0995)</span>
                <input class="fld" id="fnExpBy" type="text" value="${esc(ed?.spentBy || "")}" placeholder="\u09AF\u09C7\u09AE\u09A8: CR / \u0995\u09CB\u09B7\u09BE\u09A7\u09CD\u09AF\u0995\u09CD\u09B7">
              </label>
            </div>
            <label class="fn-field">
              <span>\u09AC\u09BF\u09B8\u09CD\u09A4\u09BE\u09B0\u09BF\u09A4 \u09A8\u09CB\u099F (\u0990\u099A\u09CD\u099B\u09BF\u0995)</span>
              <input class="fld" id="fnExpNote" type="text" value="${esc(ed?.note || "")}" placeholder="\u09A6\u09CB\u0995\u09BE\u09A8 \u09AC\u09BE \u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F \u09B8\u0982\u0996\u09CD\u09AF\u09BE">
            </label>
            <label class="fn-field">
              <span>\u09AD\u09BE\u0989\u099A\u09BE\u09B0 / \u09B0\u09B8\u09BF\u09A6\u09C7\u09B0 \u099B\u09AC\u09BF \u09AC\u09BE PDF \u0986\u09AA\u09B2\u09CB\u09A1 (\u0990\u099A\u09CD\u099B\u09BF\u0995)</span>
              <input class="fld" id="fnExpFile" type="file" accept=".png,.jpg,.jpeg,.webp,.pdf">
              ${ed?.receiptUrl ? `<small class="fn-sub-meta">\u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8 \u09B0\u09B8\u09BF\u09A6: <a href="${esc(ed.receiptUrl)}" target="_blank" rel="noopener">\u09A6\u09C7\u0996\u09C1\u09A8</a></small>` : ""}
            </label>
            <input type="hidden" id="fnExpExistingUrl" value="${esc(ed?.receiptUrl || "")}">
            <div class="frow">
              <button type="submit" class="btn pri"${busy ? " disabled" : ""}>${busy ? "\u09B8\u09C7\u09AD \u09B9\u099A\u09CD\u099B\u09C7\u2026" : ed ? "\u0986\u09AA\u09A1\u09C7\u099F \u0995\u09B0\u09C1\u09A8" : "\u0996\u09B0\u099A \u09B8\u09C7\u09AD \u0995\u09B0\u09C1\u09A8"}</button>
              <button type="button" class="btn ghost" data-close-modal>\u09AC\u09BE\u09A4\u09BF\u09B2</button>
            </div>
          </form>
        </div>
      </div>`;
      }
      if (modal.type === "config") {
        const c = funds.config;
        const stuCount = summary.students.length || 32;
        const curBatchTotal = c.totalBatchTarget > 0 ? c.totalBatchTarget : c.targetPerStudent > 0 ? c.targetPerStudent * stuCount : 0;
        const curPerStu = c.targetPerStudent > 0 ? c.targetPerStudent : curBatchTotal > 0 ? Math.ceil(curBatchTotal / stuCount) : 0;
        const calcMsg = curPerStu > 0 || curBatchTotal > 0 ? `\u09AA\u09C1\u09B0\u09CB \u09AC\u09CD\u09AF\u09BE\u099A (${stuCount} \u099C\u09A8) \u09A5\u09C7\u0995\u09C7 \u09AE\u09CB\u099F ${fmtTaka(curBatchTotal || curPerStu * stuCount)} \u09A4\u09CB\u09B2\u09BE \u09B9\u09AC\u09C7 \u2014 \u09AD\u09BE\u0997\u09C7 \u099C\u09A8\u09AA\u09CD\u09B0\u09A4\u09BF \u09AA\u09DC\u09C7 ${fmtTaka(curPerStu)}` : "\u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE \u09E6 \u09A5\u09BE\u0995\u09B2\u09C7 \u09AC\u0995\u09C7\u09DF\u09BE (Due) \u09A6\u09C7\u0996\u09BE\u09AC\u09C7 \u09A8\u09BE \u2014 \u09B6\u09C1\u09A7\u09C1 \u0995\u09C7 \u0995\u09A4 \u099F\u09BE\u0995\u09BE \u099C\u09AE\u09BE \u09A6\u09BF\u09DF\u09C7\u099B\u09C7 \u09A4\u09BE \u09A6\u09C7\u0996\u09BE\u09AC\u09C7\u0964";
        return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="\u09AB\u09BE\u09A8\u09CD\u09A1 \u0993 QR \u09B8\u09C7\u099F\u09BF\u0982\u09B8">
        <div class="fn-modal">
          <div class="fn-modal-hd">
            <h3>\u09AC\u09CD\u09AF\u09BE\u099A \u09AB\u09BE\u09A8\u09CD\u09A1 \u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE, bKash \u0993 Nagad QR</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8">\xD7</button>
          </div>
          <form id="fnConfigForm" class="fn-form">
            <div class="fn-grid2">
              <label class="fn-field">
                <span>\u09AB\u09BE\u09A8\u09CD\u09A1\u09C7\u09B0 \u09B6\u09BF\u09B0\u09CB\u09A8\u09BE\u09AE</span>
                <input class="fld" id="fnCfgTitle" type="text" value="${esc(c.fundTitle)}" required>
              </label>
              <label class="fn-field">
                <span>\u09B8\u09C7\u09AE\u09BF\u09B8\u09CD\u099F\u09BE\u09B0 / \u09B8\u09C7\u09B6\u09A8 \u09B2\u09C7\u09AC\u09C7\u09B2</span>
                <input class="fld" id="fnCfgSem" type="text" value="${esc(c.semesterLabel)}">
              </label>
            </div>
            <div class="fn-calc-box">
              <div class="fn-calc-top">
                <b>\u09AC\u09CD\u09AF\u09BE\u099A \u0995\u09BE\u09B2\u09C7\u0995\u09B6\u09A8 \u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE (${stuCount} \u099C\u09A8 \u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0)</b>
                <button type="button" class="btn ghost sm" id="fnClearTargetBtn">\u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE \u09AC\u09A8\u09CD\u09A7 (\u09E6)</button>
              </div>
              <div class="fn-grid2">
                <label class="fn-field">
                  <span>\u09AA\u09C1\u09B0\u09CB \u09AC\u09CD\u09AF\u09BE\u099A \u09A5\u09C7\u0995\u09C7 \u09AE\u09CB\u099F \u09A4\u09C1\u09B2\u09AC\u09CB (\u09F3)</span>
                  <input class="fld" id="fnCfgBatchTotal" type="number" min="0" step="1" value="${curBatchTotal}" placeholder="\u09AF\u09C7\u09AE\u09A8: 16000">
                </label>
                <label class="fn-field">
                  <span>\u099C\u09A8\u09AA\u09CD\u09B0\u09A4\u09BF \u09AD\u09BE\u0997\u09C7 \u09AA\u09DC\u09C7 (\u09F3)</span>
                  <input class="fld" id="fnCfgTarget" type="number" min="0" step="1" value="${curPerStu}" placeholder="\u09AF\u09C7\u09AE\u09A8: 500">
                </label>
              </div>
              <div class="fn-calc-hint" id="fnCfgCalcSummary">${esc(calcMsg)}</div>
            </div>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>bKash \u09A8\u09AE\u09CD\u09AC\u09B0</span>
                <input class="fld" id="fnCfgBkash" type="tel" value="${esc(c.bkashNumber)}" placeholder="01XXXXXXXXX">
              </label>
              <label class="fn-field">
                <span>bKash \u09A7\u09B0\u09A8</span>
                <select class="fld" id="fnCfgBkashType">
                  ${["Personal", "Merchant", "Agent"].map((t) => `<option value="${t}"${c.bkashType === t ? " selected" : ""}>${t}</option>`).join("")}
                </select>
              </label>
            </div>
            <label class="fn-field">
              <span>\u0985\u09AB\u09BF\u09B6\u09BF\u09DF\u09BE\u09B2 bKash QR \u099B\u09AC\u09BF \u0986\u09AA\u09B2\u09CB\u09A1 (\u0990\u099A\u09CD\u099B\u09BF\u0995 \u2014 \u09A8\u09BE \u09A6\u09BF\u09B2\u09C7 \u0985\u099F\u09CB QR \u09B9\u09AC\u09C7)</span>
              <input class="fld" id="fnCfgBkashFile" type="file" accept=".png,.jpg,.jpeg,.webp">
              ${c.bkashQrUrl ? `<div class="frow" style="margin-top:4px"><a class="btn ghost sm" href="${esc(c.bkashQrUrl)}" target="_blank" rel="noopener">\u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8 QR</a><button type="button" class="btn ghost sm" id="fnClearBkashQr">\u0995\u09BE\u09B8\u09CD\u099F\u09AE QR \u09B8\u09B0\u09BE\u09A8</button></div>` : ""}
            </label>
            <input type="hidden" id="fnCfgBkashUrl" value="${esc(c.bkashQrUrl)}">

            <div class="fn-grid2">
              <label class="fn-field">
                <span>Nagad \u09A8\u09AE\u09CD\u09AC\u09B0</span>
                <input class="fld" id="fnCfgNagad" type="tel" value="${esc(c.nagadNumber)}" placeholder="01XXXXXXXXX">
              </label>
              <label class="fn-field">
                <span>Nagad \u09A7\u09B0\u09A8</span>
                <select class="fld" id="fnCfgNagadType">
                  ${["Personal", "Merchant", "Agent"].map((t) => `<option value="${t}"${c.nagadType === t ? " selected" : ""}>${t}</option>`).join("")}
                </select>
              </label>
            </div>
            <label class="fn-field">
              <span>\u0985\u09AB\u09BF\u09B6\u09BF\u09DF\u09BE\u09B2 Nagad QR \u099B\u09AC\u09BF \u0986\u09AA\u09B2\u09CB\u09A1 (\u0990\u099A\u09CD\u099B\u09BF\u0995 \u2014 \u09A8\u09BE \u09A6\u09BF\u09B2\u09C7 \u0985\u099F\u09CB QR \u09B9\u09AC\u09C7)</span>
              <input class="fld" id="fnCfgNagadFile" type="file" accept=".png,.jpg,.jpeg,.webp">
              ${c.nagadQrUrl ? `<div class="frow" style="margin-top:4px"><a class="btn ghost sm" href="${esc(c.nagadQrUrl)}" target="_blank" rel="noopener">\u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8 QR</a><button type="button" class="btn ghost sm" id="fnClearNagadQr">\u0995\u09BE\u09B8\u09CD\u099F\u09AE QR \u09B8\u09B0\u09BE\u09A8</button></div>` : ""}
            </label>
            <input type="hidden" id="fnCfgNagadUrl" value="${esc(c.nagadQrUrl)}">

            <label class="fn-field">
              <span>\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09A8\u09BF\u09B0\u09CD\u09A6\u09C7\u09B6\u09A8\u09BE (Note)</span>
              <textarea class="fld" id="fnCfgNote" rows="2">${esc(c.paymentNote)}</textarea>
            </label>
            <div class="frow">
              <button type="submit" class="btn pri"${busy ? " disabled" : ""}>${busy ? "\u09B8\u09C7\u09AD \u09B9\u099A\u09CD\u099B\u09C7\u2026" : "\u09B8\u09C7\u099F\u09BF\u0982\u09B8 \u09B8\u09C7\u09AD \u0995\u09B0\u09C1\u09A8"}</button>
              <button type="button" class="btn ghost" data-close-modal>\u09AC\u09BE\u09A4\u09BF\u09B2</button>
            </div>
          </form>
        </div>
      </div>`;
      }
      if (modal.type === "student") {
        const stuRegNo = modal.regNo;
        const stu = summary.students.find((s) => s.regNo === stuRegNo);
        if (!stu) return "";
        return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="\u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0\u09B0 \u099C\u09AE\u09BE\u09B0 \u09B9\u09BF\u09B8\u09BE\u09AC">
        <div class="fn-modal">
          <div class="fn-modal-hd">
            <div>
              <h3>${esc(stu.name)}</h3>
              <span class="fn-reg">Reg. No: ${esc(stu.regNo)}</span>
            </div>
            <button type="button" class="fn-x" data-close-modal aria-label="\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8">\xD7</button>
          </div>
          ${summary.hasTarget ? `<div class="fn-grid2">
                  <div class="fn-kpi" style="padding:12px 14px">
                    <span class="fn-kpi-lbl">\u09AE\u09CB\u099F \u099C\u09AE\u09BE</span>
                    <div class="fn-kpi-val pos" style="font-size:20px">${fmtTaka(stu.paid)}</div>
                  </div>
                  <div class="fn-kpi" style="padding:12px 14px">
                    <span class="fn-kpi-lbl">\u09AC\u09BE\u0995\u09BF (Due)</span>
                    <div class="fn-kpi-val ${stu.due > 0 ? "warn" : ""}" style="font-size:20px">${fmtTaka(stu.due)}</div>
                  </div>
                </div>` : `<div class="fn-kpi" style="padding:12px 14px">
                  <span class="fn-kpi-lbl">\u09AE\u09CB\u099F \u099C\u09AE\u09BE</span>
                  <div class="fn-kpi-val pos" style="font-size:20px">${fmtTaka(stu.paid)}</div>
                </div>`}
          ${stu.entries.length ? `<ul class="fn-stmt-list">
                  ${stu.entries.map(
          (c) => `<li>
                    <div>
                      <b>${fmtTaka(c.amount)} \xB7 ${esc(c.method)}</b>
                      <small class="fn-sub-meta">${esc(c.paidDate)}${c.trxId ? ` \xB7 Trx: ${esc(c.trxId)}` : ""}${c.note ? ` \xB7 ${esc(c.note)}` : ""}</small>
                    </div>
                    ${admin ? `<div class="frow">
                            <button type="button" class="btn ghost sm" data-edit-dep="${esc(c.id)}">\u098F\u09A1\u09BF\u099F</button>
                            <button type="button" class="btn ghost sm" data-del-dep="${esc(c.id)}">\u09AE\u09C1\u099B\u09C1\u09A8</button>
                          </div>` : ""}
                  </li>`
        ).join("")}
                </ul>` : `<p class="fn-pay-note" style="padding:12px 0">\u098F\u0987 \u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0\u09B0 \u0995\u09CB\u09A8\u09CB \u099C\u09AE\u09BE \u098F\u0996\u09A8\u09CB \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u0995\u09B0\u09BE \u09B9\u09DF\u09A8\u09BF\u0964</p>`}
          <div class="frow">
            ${admin ? `<button type="button" class="btn pri sm" data-quick-pay="${esc(stu.regNo)}">+ \u09A8\u09A4\u09C1\u09A8 \u099C\u09AE\u09BE \u09AF\u09CB\u0997</button>` : ""}
            <button type="button" class="btn ghost sm" data-close-modal>\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8</button>
          </div>
        </div>
      </div>`;
      }
      if (modal.type === "confirm") {
        return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="\u09A8\u09BF\u09B6\u09CD\u099A\u09BF\u09A4 \u0995\u09B0\u09C1\u09A8">
        <div class="fn-modal sm">
          <div class="fn-modal-hd">
            <h3>\u09A8\u09BF\u09B6\u09CD\u099A\u09BF\u09A4 \u0995\u09B0\u09C1\u09A8</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="\u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C1\u09A8">\xD7</button>
          </div>
          <p class="fn-pay-note" style="font-size:14px;color:var(--ink)">${esc(modal.message)}</p>
          <div class="frow">
            <button type="button" class="btn pri sm" id="fnConfirmYes"${busy ? " disabled" : ""}>${busy ? "\u09AE\u09C1\u099B\u09BE \u09B9\u099A\u09CD\u099B\u09C7\u2026" : "\u09B9\u09CD\u09AF\u09BE\u0981, \u09AE\u09C1\u099B\u09C7 \u09AB\u09C7\u09B2\u09C1\u09A8"}</button>
            <button type="button" class="btn ghost sm" data-close-modal>\u09AC\u09BE\u09A4\u09BF\u09B2</button>
          </div>
        </div>
      </div>`;
      }
      return "";
    }
    async function syncQrCodes(funds) {
      const tasks = [];
      const bk = funds.config.bkashNumber.trim();
      const ng = funds.config.nagadNumber.trim();
      if (bk && !funds.config.bkashQrUrl && !qrSvgCache.has(bk)) {
        tasks.push(ensureQrSvg(bk).then(() => void 0));
      }
      if (ng && !funds.config.nagadQrUrl && !qrSvgCache.has(ng)) {
        tasks.push(ensureQrSvg(ng).then(() => void 0));
      }
      if (tasks.length) {
        await Promise.all(tasks);
        render();
      }
    }
    function exportCsv(funds, summary) {
      const header = summary.hasTarget ? ["Reg No", "Student Name", "Paid (BDT)", "Due (BDT)", "Status", "Last Method", "Last Paid Date"] : ["Reg No", "Student Name", "Paid (BDT)", "Status", "Last Method", "Last Paid Date"];
      const rows = [
        header,
        ...summary.students.map(
          (s) => summary.hasTarget ? [s.regNo, s.name, String(s.paid), String(s.due), s.status.toUpperCase(), s.lastMethod || "", s.lastDate || ""] : [s.regNo, s.name, String(s.paid), s.paid > 0 ? "DEPOSITED" : "NO DEPOSIT", s.lastMethod || "", s.lastDate || ""]
        ),
        [],
        ["Expense Date", "Purpose", "Category", "Amount (BDT)", "Spent By", "Note"],
        ...funds.expenses.map((e) => [e.spentDate, e.title, e.category, String(e.amount), e.spentBy, e.note])
      ];
      const csv = rows.map((r) => r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `GENESIS22-Batch-Funds-${todayIso()}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1e3);
      toast("CSV \u09AB\u09BE\u09A8\u09CD\u09A1 \u09B8\u09CD\u099F\u09C7\u099F\u09AE\u09C7\u09A8\u09CD\u099F \u09A1\u09BE\u0989\u09A8\u09B2\u09CB\u09A1 \u09B9\u09DF\u09C7\u099B\u09C7");
    }
    function render() {
      const funds = getFundsData();
      const summary = computeSummary(funds);
      const admin = isAdmin();
      const bridge = getAdminBridge();
      const adminName = bridge?.getUser?.() || "Admin";
      const balanceState = summary.balance > 0 ? { cls: "pos", label: "\u0989\u09A6\u09CD\u09AC\u09C3\u09A4\u09CD\u09A4 \xB7 Available Balance" } : summary.balance === 0 ? { cls: "", label: "\u09B6\u09C2\u09A8\u09CD\u09AF \u09AC\u09CD\u09AF\u09BE\u09B2\u09C7\u09A8\u09CD\u09B8 \xB7 Balanced" } : { cls: "neg", label: "\u0998\u09BE\u099F\u09A4\u09BF \xB7 Deficit" };
      const activeBody = activeTab === "students" ? renderStudentsTab(funds, summary, admin) : activeTab === "expenses" ? renderExpensesTab(funds, summary, admin) : renderActivityTab(funds);
      const subtitleText = summary.hasTarget ? `${esc(funds.config.semesterLabel)} \xB7 \u09AA\u09C1\u09B0\u09CB \u09AC\u09CD\u09AF\u09BE\u099A \u09B2\u0995\u09CD\u09B7\u09CD\u09AF ${fmtTaka(summary.totalTarget)} \xB7 \u09AD\u09BE\u0997\u09C7 \u099C\u09A8\u09AA\u09CD\u09B0\u09A4\u09BF ${fmtTaka(summary.target)} (${summary.students.length} \u099C\u09A8)` : `${esc(funds.config.semesterLabel)} \xB7 \u09AE\u09CB\u099F \u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0 ${summary.students.length} \u099C\u09A8`;
      mount.innerHTML = `<div class="fn-root">
      <div class="fn-header">
        <div>
          <div class="fn-kick">SUST 36TH BATCH \xB7 GEB 22ND BATCH TREASURY</div>
          <h2>${esc(funds.config.fundTitle || "Batch Funds")}</h2>
          <p class="fn-sub">${subtitleText}</p>
        </div>
        <div class="fn-actions">
          ${admin ? `<span class="fn-admin-tag">\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8: ${esc(adminName)}</span>
                 <button type="button" class="btn pri sm" id="fnBtnAddDep">+ \u099C\u09AE\u09BE \u09AF\u09CB\u0997</button>
                 <button type="button" class="btn ghost sm" id="fnBtnAddExp">+ \u0996\u09B0\u099A \u09AF\u09CB\u0997</button>
                 <button type="button" class="btn ghost sm" id="fnBtnCfg">\u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE \u0993 QR</button>
                 <button type="button" class="btn ghost sm" id="fnBtnLogout">\u09B2\u0997\u0986\u0989\u099F</button>` : `<button type="button" class="btn pri sm" id="fnBtnLogin">\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u098F\u09A1\u09BF\u099F</button>`}
          <button type="button" class="btn ghost sm" id="fnBtnPrint">\u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F \u09B0\u09BF\u09AA\u09CB\u09B0\u09CD\u099F</button>
        </div>
      </div>

      <div class="fn-kpi-grid${summary.hasTarget ? "" : " cols-3"}">
        <div class="fn-kpi">
          <div class="fn-kpi-lbl"><span>\u09AE\u09CB\u099F \u099C\u09AE\u09BE \xB7 Total Collected</span></div>
          <div class="fn-kpi-val pos">${fmtTaka(summary.totalCollected)}</div>
          ${summary.hasTarget ? `<div class="fn-prog"><div class="fn-prog-fill" style="width:${summary.pct}%"></div></div>
                 <div class="fn-kpi-meta">${summary.paidCount}/${summary.students.length} \u099C\u09A8 \u09AA\u09C2\u09B0\u09CD\u09A3 \u09AA\u09B0\u09BF\u09B6\u09CB\u09A7 (${summary.pct}%)</div>` : `<div class="fn-kpi-meta">${summary.depositedCount}/${summary.students.length} \u099C\u09A8 \u099C\u09AE\u09BE \u09A6\u09BF\u09DF\u09C7\u099B\u09C7\u09A8</div>`}
        </div>
        <div class="fn-kpi">
          <div class="fn-kpi-lbl"><span>\u09AE\u09CB\u099F \u0996\u09B0\u099A \xB7 Total Spent</span></div>
          <div class="fn-kpi-val">${fmtTaka(summary.totalSpent)}</div>
          <div class="fn-kpi-meta">${funds.expenses.length}\u099F\u09BF \u0996\u09B0\u099A\u09C7\u09B0 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF</div>
        </div>
        <div class="fn-kpi">
          <div class="fn-kpi-lbl"><span>\u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8 \u09AC\u09CD\u09AF\u09BE\u09B2\u09C7\u09A8\u09CD\u09B8 \xB7 Remaining</span></div>
          <div class="fn-kpi-val ${balanceState.cls}">${fmtTaka(summary.balance)}</div>
          <div class="fn-kpi-meta">${balanceState.label}</div>
        </div>
        ${summary.hasTarget ? `<div class="fn-kpi">
                <div class="fn-kpi-lbl"><span>\u09AC\u0995\u09C7\u09DF\u09BE \u0993 \u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE \xB7 Pending Due</span></div>
                <div class="fn-kpi-val ${summary.totalPendingDue > 0 ? "warn" : ""}">${fmtTaka(summary.totalPendingDue)}</div>
                <div class="fn-kpi-meta">\u09B2\u0995\u09CD\u09B7\u09CD\u09AF ${fmtTaka(summary.totalTarget)} \xB7 \u09AD\u09BE\u0997\u09C7 \u099C\u09A8\u09AA\u09CD\u09B0\u09A4\u09BF ${fmtTaka(summary.target)} \xB7 \u09AC\u09BE\u0995\u09BF ${summary.dueCount + summary.partialCount} \u099C\u09A8</div>
              </div>` : ""}
      </div>

      <div class="fn-pay-grid">
        ${renderQrMarkup("bKash", "bkash", funds.config.bkashNumber, funds.config.bkashType, funds.config.bkashQrUrl, funds.config.paymentNote)}
        ${renderQrMarkup("Nagad", "nagad", funds.config.nagadNumber, funds.config.nagadType, funds.config.nagadQrUrl, funds.config.paymentNote)}
      </div>

      <div class="fn-panel">
        <div class="fn-panel-top">
          <div class="fn-seg" role="tablist" aria-label="\u09AC\u09CD\u09AF\u09BE\u099A \u09AB\u09BE\u09A8\u09CD\u09A1\u09B8 \u09AD\u09BF\u0989">
            <button type="button" role="tab" data-fn-tab="students" class="${activeTab === "students" ? "on" : ""}" aria-selected="${activeTab === "students"}">\u09B8\u09CD\u099F\u09C1\u09A1\u09C7\u09A8\u09CD\u099F \u099C\u09AE\u09BE (${summary.students.length})</button>
            <button type="button" role="tab" data-fn-tab="expenses" class="${activeTab === "expenses" ? "on" : ""}" aria-selected="${activeTab === "expenses"}">\u0996\u09B0\u099A\u09C7\u09B0 \u09B9\u09BF\u09B8\u09BE\u09AC (${funds.expenses.length})</button>
            <button type="button" role="tab" data-fn-tab="activity" class="${activeTab === "activity" ? "on" : ""}" aria-selected="${activeTab === "activity"}">\u09B8\u09AC \u09B2\u09C7\u09A8\u09A6\u09C7\u09A8 (${funds.contributions.length + funds.expenses.length})</button>
          </div>
          ${admin ? `<span class="fn-reg">\u09AF\u09C7\u0995\u09CB\u09A8\u09CB \u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0\u09B0 \u09AA\u09BE\u09B6\u09C7 "+ \u099C\u09AE\u09BE" \u099A\u09C7\u09AA\u09C7 \u09A6\u09CD\u09B0\u09C1\u09A4 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09A6\u09BF\u09A8</span>` : `<span class="fn-reg">\u09B6\u09C1\u09A7\u09C1\u09AE\u09BE\u09A4\u09CD\u09B0 \u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u098F\u09A1\u09BF\u099F \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC\u09C7\u09A8</span>`}
        </div>
        ${activeBody}
      </div>

      ${renderModal(funds, summary, admin)}
    </div>`;
      void syncQrCodes(funds);
    }
    function bindEvents() {
      if (mount.dataset.bound) return;
      mount.dataset.bound = "1";
      mount.addEventListener("input", (e) => {
        const target = e.target;
        if (target.id === "fnStuSearch") {
          studentQuery = target.value;
          const pos = target.selectionStart || studentQuery.length;
          render();
          const next = document.getElementById("fnStuSearch");
          if (next) {
            next.focus();
            next.setSelectionRange(pos, pos);
          }
        } else if (target.id === "fnExpSearch") {
          expenseQuery = target.value;
          const pos = target.selectionStart || expenseQuery.length;
          render();
          const next = document.getElementById("fnExpSearch");
          if (next) {
            next.focus();
            next.setSelectionRange(pos, pos);
          }
        } else if (target.id === "fnCfgBatchTotal" || target.id === "fnCfgTarget") {
          const batchInp = document.getElementById("fnCfgBatchTotal");
          const perInp = document.getElementById("fnCfgTarget");
          const hintEl = document.getElementById("fnCfgCalcSummary");
          const stuCount = GEB_STUDENTS.length || 32;
          if (batchInp && perInp) {
            if (target.id === "fnCfgBatchTotal") {
              const tot = Math.max(0, Math.round(Number(batchInp.value) || 0));
              const share = tot > 0 ? Math.ceil(tot / stuCount) : 0;
              perInp.value = String(share);
            } else {
              const share = Math.max(0, Math.round(Number(perInp.value) || 0));
              batchInp.value = String(share * stuCount);
            }
            if (hintEl) {
              const bVal = Math.max(0, Math.round(Number(batchInp.value) || 0));
              const pVal = Math.max(0, Math.round(Number(perInp.value) || 0));
              hintEl.textContent = bVal > 0 || pVal > 0 ? `\u09AA\u09C1\u09B0\u09CB \u09AC\u09CD\u09AF\u09BE\u099A (${stuCount} \u099C\u09A8) \u09A5\u09C7\u0995\u09C7 \u09AE\u09CB\u099F ${fmtTaka(bVal)} \u09A4\u09CB\u09B2\u09BE \u09B9\u09AC\u09C7 \u2014 \u09AD\u09BE\u0997\u09C7 \u099C\u09A8\u09AA\u09CD\u09B0\u09A4\u09BF \u09AA\u09DC\u09C7 ${fmtTaka(pVal)}` : "\u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE \u09E6 \u09A5\u09BE\u0995\u09B2\u09C7 \u09AC\u0995\u09C7\u09DF\u09BE (Due) \u09A6\u09C7\u0996\u09BE\u09AC\u09C7 \u09A8\u09BE \u2014 \u09B6\u09C1\u09A7\u09C1 \u0995\u09C7 \u0995\u09A4 \u099F\u09BE\u0995\u09BE \u099C\u09AE\u09BE \u09A6\u09BF\u09DF\u09C7\u099B\u09C7 \u09A4\u09BE \u09A6\u09C7\u0996\u09BE\u09AC\u09C7\u0964";
            }
          }
        }
      });
      mount.addEventListener("change", (e) => {
        const target = e.target;
        if (target.id === "fnStuSort") {
          studentSort = target.value || "reg";
          render();
        } else if (target.id === "fnExpCat") {
          expenseCatFilter = target.value || "all";
          render();
        }
      });
      mount.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.target;
        if (form.id === "fnLoginForm") {
          const u = document.getElementById("fnLoginUser").value.trim();
          const p = document.getElementById("fnLoginPass").value;
          busy = true;
          render();
          try {
            const res = await api("/api/admin/login", { method: "POST", body: JSON.stringify({ username: u, password: p }) });
            const bridge = getAdminBridge();
            if (bridge?.setSession) bridge.setSession(res.token, res.username, "password");
            else sessionStorage.setItem("geb_admin_token_v1", res.token);
            modal = null;
            toast("\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u09AE\u09CB\u09A1 \u099A\u09BE\u09B2\u09C1 \u09B9\u09DF\u09C7\u099B\u09C7");
          } catch (err) {
            modal = { type: "login", error: err.message || "\u09B2\u0997\u0987\u09A8 \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5 \u09B9\u09DF\u09C7\u099B\u09C7" };
          } finally {
            busy = false;
            render();
          }
          return;
        }
        if (form.id === "fnDepositForm") {
          const editId = form.dataset.editId || "";
          const [regNo, studentName] = document.getElementById("fnDepStudent").value.split("::");
          const amount = Number(document.getElementById("fnDepAmount").value);
          const method = document.getElementById("fnDepMethod").value;
          const paidDate = document.getElementById("fnDepDate").value;
          const trxId = document.getElementById("fnDepTrx").value.trim();
          const note = document.getElementById("fnDepNote").value.trim();
          busy = true;
          render();
          try {
            const res = editId ? await api(`/api/admin/funds/contributions/${encodeURIComponent(editId)}`, {
              method: "PUT",
              body: JSON.stringify({ regNo, studentName, amount, method, paidDate, trxId, note })
            }) : await api("/api/admin/funds/contributions", {
              method: "POST",
              body: JSON.stringify({ regNo, studentName, amount, method, paidDate, trxId, note })
            });
            refreshAppData(res.data);
            modal = null;
            toast(editId ? "\u099C\u09AE\u09BE\u09B0 \u09A4\u09A5\u09CD\u09AF \u0986\u09AA\u09A1\u09C7\u099F \u09B9\u09DF\u09C7\u099B\u09C7" : "\u099C\u09AE\u09BE \u09B8\u09AB\u09B2\u09AD\u09BE\u09AC\u09C7 \u09AF\u09CB\u0997 \u09B9\u09DF\u09C7\u099B\u09C7");
          } catch (err) {
            toast(err.message || "\u09B8\u09C7\u09AD \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF");
          } finally {
            busy = false;
            render();
          }
          return;
        }
        if (form.id === "fnExpenseForm") {
          const editId = form.dataset.editId || "";
          const title = document.getElementById("fnExpTitle").value.trim();
          const category = document.getElementById("fnExpCatInput").value;
          const amount = Number(document.getElementById("fnExpAmt").value);
          const spentDate = document.getElementById("fnExpDate").value;
          const spentBy = document.getElementById("fnExpBy").value.trim();
          const note = document.getElementById("fnExpNote").value.trim();
          const fileInp = document.getElementById("fnExpFile");
          let receiptUrl = document.getElementById("fnExpExistingUrl")?.value || "";
          const file = fileInp?.files?.[0];
          busy = true;
          render();
          try {
            if (file) {
              if (file.size > 25 * 1024 * 1024) throw new Error("\u09AB\u09BE\u0987\u09B2\u09C7\u09B0 \u0986\u0995\u09BE\u09B0 \u09E8\u09EB MB-\u098F\u09B0 \u0995\u09AE \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7");
              const b64 = await readAsBase64(file);
              const up = await api("/api/admin/upload", {
                method: "POST",
                body: JSON.stringify({ filename: file.name, dataBase64: b64 })
              });
              receiptUrl = up.url;
            }
            const res = editId ? await api(`/api/admin/funds/expenses/${encodeURIComponent(editId)}`, {
              method: "PUT",
              body: JSON.stringify({ title, category, amount, spentDate, spentBy, note, receiptUrl: receiptUrl || null })
            }) : await api("/api/admin/funds/expenses", {
              method: "POST",
              body: JSON.stringify({ title, category, amount, spentDate, spentBy, note, receiptUrl })
            });
            refreshAppData(res.data);
            modal = null;
            toast(editId ? "\u0996\u09B0\u099A\u09C7\u09B0 \u09A4\u09A5\u09CD\u09AF \u0986\u09AA\u09A1\u09C7\u099F \u09B9\u09DF\u09C7\u099B\u09C7" : "\u0996\u09B0\u099A \u09B8\u09AB\u09B2\u09AD\u09BE\u09AC\u09C7 \u09AF\u09CB\u0997 \u09B9\u09DF\u09C7\u099B\u09C7");
          } catch (err) {
            toast(err.message || "\u0996\u09B0\u099A \u09B8\u09C7\u09AD \u09B9\u09DF\u09A8\u09BF");
          } finally {
            busy = false;
            render();
          }
          return;
        }
        if (form.id === "fnConfigForm") {
          const fundTitle = document.getElementById("fnCfgTitle").value.trim();
          const totalBatchTarget = Math.max(0, Math.round(Number(document.getElementById("fnCfgBatchTotal").value) || 0));
          const targetPerStudent = Math.max(0, Math.round(Number(document.getElementById("fnCfgTarget").value) || 0));
          const semesterLabel = document.getElementById("fnCfgSem").value.trim();
          const bkashNumber = document.getElementById("fnCfgBkash").value.trim();
          const bkashType = document.getElementById("fnCfgBkashType").value;
          let bkashQrUrl = document.getElementById("fnCfgBkashUrl").value.trim();
          const bkFile = document.getElementById("fnCfgBkashFile")?.files?.[0];
          const nagadNumber = document.getElementById("fnCfgNagad").value.trim();
          const nagadType = document.getElementById("fnCfgNagadType").value;
          let nagadQrUrl = document.getElementById("fnCfgNagadUrl").value.trim();
          const ngFile = document.getElementById("fnCfgNagadFile")?.files?.[0];
          const paymentNote = document.getElementById("fnCfgNote").value.trim();
          busy = true;
          render();
          try {
            if (bkFile) {
              if (bkFile.size > 10 * 1024 * 1024) throw new Error("QR \u099B\u09AC\u09BF\u09B0 \u0986\u0995\u09BE\u09B0 \u09E7\u09E6 MB-\u098F\u09B0 \u0995\u09AE \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7");
              const b64 = await readAsBase64(bkFile);
              const up = await api("/api/admin/upload", {
                method: "POST",
                body: JSON.stringify({ filename: bkFile.name, dataBase64: b64 })
              });
              bkashQrUrl = up.url;
            }
            if (ngFile) {
              if (ngFile.size > 10 * 1024 * 1024) throw new Error("QR \u099B\u09AC\u09BF\u09B0 \u0986\u0995\u09BE\u09B0 \u09E7\u09E6 MB-\u098F\u09B0 \u0995\u09AE \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7");
              const b64 = await readAsBase64(ngFile);
              const up = await api("/api/admin/upload", {
                method: "POST",
                body: JSON.stringify({ filename: ngFile.name, dataBase64: b64 })
              });
              nagadQrUrl = up.url;
            }
            const res = await api("/api/admin/funds/config", {
              method: "PUT",
              body: JSON.stringify({
                fundTitle,
                semesterLabel,
                totalBatchTarget,
                targetPerStudent,
                bkashNumber,
                bkashType,
                bkashQrUrl,
                nagadNumber,
                nagadType,
                nagadQrUrl,
                paymentNote
              })
            });
            refreshAppData(res.data);
            modal = null;
            toast("\u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE, QR \u0993 \u09AB\u09BE\u09A8\u09CD\u09A1 \u09B8\u09C7\u099F\u09BF\u0982\u09B8 \u09B8\u09C7\u09AD \u09B9\u09DF\u09C7\u099B\u09C7");
          } catch (err) {
            toast(err.message || "\u09B8\u09C7\u099F\u09BF\u0982\u09B8 \u09B8\u09C7\u09AD \u09B9\u09DF\u09A8\u09BF");
          } finally {
            busy = false;
            render();
          }
        }
      });
      mount.addEventListener("click", async (e) => {
        const target = e.target;
        if (target.classList.contains("fn-backdrop") || target.closest("[data-close-modal]")) {
          modal = null;
          render();
          return;
        }
        if (target.closest("#fnConfirmYes") && modal?.type === "confirm" && !busy) {
          const fn = modal.onConfirm;
          busy = true;
          render();
          try {
            await fn();
          } finally {
            busy = false;
            render();
          }
          return;
        }
        const tabBtn = target.closest("[data-fn-tab]");
        if (tabBtn?.dataset.fnTab) {
          activeTab = tabBtn.dataset.fnTab;
          render();
          return;
        }
        const stFilter = target.closest("[data-st-filter]");
        if (stFilter?.dataset.stFilter) {
          statusFilter = stFilter.dataset.stFilter;
          render();
          return;
        }
        const copyBtn = target.closest("[data-copy-num]");
        if (copyBtn?.dataset.copyNum) {
          const num = copyBtn.dataset.copyNum;
          if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(num).then(() => toast(`${num} \u0995\u09AA\u09BF \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7`)).catch(() => toast(num));
          } else {
            toast(num);
          }
          return;
        }
        const zoomBtn = target.closest("[data-zoom-qr]");
        if (zoomBtn?.dataset.zoomQr) {
          const funds = getFundsData();
          const gw = zoomBtn.dataset.zoomQr === "nagad" ? "nagad" : "bkash";
          modal = {
            type: "qr",
            gateway: gw,
            number: gw === "bkash" ? funds.config.bkashNumber : funds.config.nagadNumber,
            accountType: gw === "bkash" ? funds.config.bkashType : funds.config.nagadType,
            qrUrl: gw === "bkash" ? funds.config.bkashQrUrl : funds.config.nagadQrUrl
          };
          render();
          return;
        }
        if (target.closest("#fnBtnLogin")) {
          modal = { type: "login" };
          render();
          return;
        }
        if (target.closest("#fnGoogleLogin") && !busy) {
          const gAuth = window.GEBAuth;
          if (!gAuth?.signInWithGoogle) {
            modal = { type: "login", error: "Google Auth \u098F\u0996\u09A8\u09CB \u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4 \u09A8\u09DF" };
            render();
            return;
          }
          busy = true;
          render();
          try {
            const { token: idToken } = await gAuth.signInWithGoogle();
            const sessRes = await fetch("/api/auth/session", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` }
            }).then((r) => r.json());
            if (!sessRes.ok) throw new Error(sessRes.error || "Google \u09B2\u0997\u0987\u09A8 \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5");
            if (!sessRes.isAdmin) throw new Error("\u098F\u0987 Google \u0985\u09CD\u09AF\u09BE\u0995\u09BE\u0989\u09A8\u09CD\u099F\u09C7 \u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u0985\u09CD\u09AF\u09BE\u0995\u09CD\u09B8\u09C7\u09B8 \u09A8\u09C7\u0987");
            const bridge = getAdminBridge();
            if (bridge?.setSession) bridge.setSession(idToken, sessRes.user.email, "firebase");
            modal = null;
            toast("Google \u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u09B2\u0997\u0987\u09A8 \u09B8\u09AB\u09B2 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7");
          } catch (err) {
            modal = { type: "login", error: err.message || "Google \u09B2\u0997\u0987\u09A8 \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5" };
          } finally {
            busy = false;
            render();
          }
          return;
        }
        if (target.closest("#fnBtnLogout")) {
          const bridge = getAdminBridge();
          if (bridge?.logout) await bridge.logout();
          else sessionStorage.removeItem("geb_admin_token_v1");
          toast("\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u09B2\u0997\u0986\u0989\u099F \u09B9\u09DF\u09C7\u099B\u09C7");
          render();
          return;
        }
        if (target.closest("#fnBtnPrint")) {
          document.body.classList.add("fn-printing");
          window.print();
          setTimeout(() => document.body.classList.remove("fn-printing"), 800);
          return;
        }
        if (target.closest("#fnCsvBtn")) {
          const funds = getFundsData();
          exportCsv(funds, computeSummary(funds));
          return;
        }
        if (target.closest("#fnBtnAddDep")) {
          modal = { type: "deposit" };
          render();
          return;
        }
        if (target.closest("#fnBtnAddExp") || target.closest("#fnAddExpInline") || target.closest("#fnAddExpEmpty")) {
          modal = { type: "expense" };
          render();
          return;
        }
        if (target.closest("#fnBtnCfg")) {
          modal = { type: "config" };
          render();
          return;
        }
        if (target.closest("#fnClearTargetBtn")) {
          const batchInp = document.getElementById("fnCfgBatchTotal");
          const perInp = document.getElementById("fnCfgTarget");
          const hintEl = document.getElementById("fnCfgCalcSummary");
          if (batchInp) batchInp.value = "0";
          if (perInp) perInp.value = "0";
          if (hintEl) hintEl.textContent = "\u09B2\u0995\u09CD\u09B7\u09CD\u09AF\u09AE\u09BE\u09A4\u09CD\u09B0\u09BE \u09E6 \u09A5\u09BE\u0995\u09B2\u09C7 \u09AC\u0995\u09C7\u09DF\u09BE (Due) \u09A6\u09C7\u0996\u09BE\u09AC\u09C7 \u09A8\u09BE \u2014 \u09B6\u09C1\u09A7\u09C1 \u0995\u09C7 \u0995\u09A4 \u099F\u09BE\u0995\u09BE \u099C\u09AE\u09BE \u09A6\u09BF\u09DF\u09C7\u099B\u09C7 \u09A4\u09BE \u09A6\u09C7\u0996\u09BE\u09AC\u09C7\u0964";
          return;
        }
        if (target.closest("#fnClearBkashQr")) {
          const inp = document.getElementById("fnCfgBkashUrl");
          if (inp) inp.value = "";
          toast("\u09AC\u09BF\u0995\u09BE\u09B6 \u0995\u09BE\u09B8\u09CD\u099F\u09AE QR \u09B8\u09B0\u09BE\u09A8\u09CB \u09B9\u09DF\u09C7\u099B\u09C7 \u2014 \u09B8\u09C7\u09AD \u0995\u09B0\u09C1\u09A8");
          return;
        }
        if (target.closest("#fnClearNagadQr")) {
          const inp = document.getElementById("fnCfgNagadUrl");
          if (inp) inp.value = "";
          toast("\u09A8\u0997\u09A6 \u0995\u09BE\u09B8\u09CD\u099F\u09AE QR \u09B8\u09B0\u09BE\u09A8\u09CB \u09B9\u09DF\u09C7\u099B\u09C7 \u2014 \u09B8\u09C7\u09AD \u0995\u09B0\u09C1\u09A8");
          return;
        }
        const quickPay = target.closest("[data-quick-pay]");
        if (quickPay?.dataset.quickPay) {
          modal = { type: "deposit", prefillRegNo: quickPay.dataset.quickPay };
          render();
          return;
        }
        const viewStu = target.closest("[data-view-stu]");
        if (viewStu?.dataset.viewStu) {
          modal = { type: "student", regNo: viewStu.dataset.viewStu };
          render();
          return;
        }
        const editDep = target.closest("[data-edit-dep]");
        if (editDep?.dataset.editDep) {
          const funds = getFundsData();
          const found = funds.contributions.find((c) => c.id === editDep.dataset.editDep);
          if (found) {
            modal = { type: "deposit", edit: found };
            render();
          }
          return;
        }
        const delDep = target.closest("[data-del-dep]");
        if (delDep?.dataset.delDep) {
          const depId = delDep.dataset.delDep;
          modal = {
            type: "confirm",
            message: "\u098F\u0987 \u09B6\u09BF\u0995\u09CD\u09B7\u09BE\u09B0\u09CD\u09A5\u09C0\u09B0 \u099C\u09AE\u09BE\u09B0 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09B8\u09CD\u09A5\u09BE\u09DF\u09C0\u09AD\u09BE\u09AC\u09C7 \u09AE\u09C1\u099B\u09C7 \u09AB\u09C7\u09B2\u09AC\u09C7\u09A8?",
            onConfirm: async () => {
              const res = await api(`/api/admin/funds/contributions/${encodeURIComponent(depId)}`, { method: "DELETE" });
              refreshAppData(res.data);
              modal = null;
              toast("\u099C\u09AE\u09BE\u09B0 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09AE\u09C1\u099B\u09C7 \u09AB\u09C7\u09B2\u09BE \u09B9\u09DF\u09C7\u099B\u09C7");
            }
          };
          render();
          return;
        }
        const editExp = target.closest("[data-edit-exp]");
        if (editExp?.dataset.editExp) {
          const funds = getFundsData();
          const found = funds.expenses.find((x) => x.id === editExp.dataset.editExp);
          if (found) {
            modal = { type: "expense", edit: found };
            render();
          }
          return;
        }
        const delExp = target.closest("[data-del-exp]");
        if (delExp?.dataset.delExp) {
          const expId = delExp.dataset.delExp;
          modal = {
            type: "confirm",
            message: "\u098F\u0987 \u0996\u09B0\u099A\u09C7\u09B0 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09B8\u09CD\u09A5\u09BE\u09DF\u09C0\u09AD\u09BE\u09AC\u09C7 \u09AE\u09C1\u099B\u09C7 \u09AB\u09C7\u09B2\u09AC\u09C7\u09A8?",
            onConfirm: async () => {
              const res = await api(`/api/admin/funds/expenses/${encodeURIComponent(expId)}`, { method: "DELETE" });
              refreshAppData(res.data);
              modal = null;
              toast("\u0996\u09B0\u099A\u09C7\u09B0 \u098F\u09A8\u09CD\u099F\u09CD\u09B0\u09BF \u09AE\u09C1\u099B\u09C7 \u09AB\u09C7\u09B2\u09BE \u09B9\u09DF\u09C7\u099B\u09C7");
            }
          };
          render();
        }
      });
      window.addEventListener("geb:admin-auth", () => {
        render();
      });
    }
    bindEvents();
    render();
  }
  var w = window;
  w.GEBReady = w.GEBReady || [];
  w.GEBReady.push(() => {
    initBatchFunds();
  });
})();
