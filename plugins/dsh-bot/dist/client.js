window.__ModuleLoader__.load({id:"@wtt/dsh-bot",factory:(require)=>{const module={exports:{}};const exports=module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/qrcode-generator/dist/qrcode.js
var require_qrcode = __commonJS({
  "node_modules/qrcode-generator/dist/qrcode.js"(exports, module2) {
    var qrcode = (function() {
      var qrcode2 = function(typeNumber, errorCorrectionLevel) {
        var PAD0 = 236;
        var PAD1 = 17;
        var _typeNumber = typeNumber;
        var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
        var _modules = null;
        var _moduleCount = 0;
        var _dataCache = null;
        var _dataList = [];
        var _this = {};
        var makeImpl = function(test, maskPattern) {
          _moduleCount = _typeNumber * 4 + 17;
          _modules = (function(moduleCount) {
            var modules = new Array(moduleCount);
            for (var row = 0; row < moduleCount; row += 1) {
              modules[row] = new Array(moduleCount);
              for (var col = 0; col < moduleCount; col += 1) {
                modules[row][col] = null;
              }
            }
            return modules;
          })(_moduleCount);
          setupPositionProbePattern(0, 0);
          setupPositionProbePattern(_moduleCount - 7, 0);
          setupPositionProbePattern(0, _moduleCount - 7);
          setupPositionAdjustPattern();
          setupTimingPattern();
          setupTypeInfo(test, maskPattern);
          if (_typeNumber >= 7) {
            setupTypeNumber(test);
          }
          if (_dataCache == null) {
            _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
          }
          mapData(_dataCache, maskPattern);
        };
        var setupPositionProbePattern = function(row, col) {
          for (var r = -1; r <= 7; r += 1) {
            if (row + r <= -1 || _moduleCount <= row + r) continue;
            for (var c = -1; c <= 7; c += 1) {
              if (col + c <= -1 || _moduleCount <= col + c) continue;
              if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        };
        var getBestMaskPattern = function() {
          var minLostPoint = 0;
          var pattern = 0;
          for (var i = 0; i < 8; i += 1) {
            makeImpl(true, i);
            var lostPoint = QRUtil.getLostPoint(_this);
            if (i == 0 || minLostPoint > lostPoint) {
              minLostPoint = lostPoint;
              pattern = i;
            }
          }
          return pattern;
        };
        var setupTimingPattern = function() {
          for (var r = 8; r < _moduleCount - 8; r += 1) {
            if (_modules[r][6] != null) {
              continue;
            }
            _modules[r][6] = r % 2 == 0;
          }
          for (var c = 8; c < _moduleCount - 8; c += 1) {
            if (_modules[6][c] != null) {
              continue;
            }
            _modules[6][c] = c % 2 == 0;
          }
        };
        var setupPositionAdjustPattern = function() {
          var pos = QRUtil.getPatternPosition(_typeNumber);
          for (var i = 0; i < pos.length; i += 1) {
            for (var j = 0; j < pos.length; j += 1) {
              var row = pos[i];
              var col = pos[j];
              if (_modules[row][col] != null) {
                continue;
              }
              for (var r = -2; r <= 2; r += 1) {
                for (var c = -2; c <= 2; c += 1) {
                  if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
                    _modules[row + r][col + c] = true;
                  } else {
                    _modules[row + r][col + c] = false;
                  }
                }
              }
            }
          }
        };
        var setupTypeNumber = function(test) {
          var bits = QRUtil.getBCHTypeNumber(_typeNumber);
          for (var i = 0; i < 18; i += 1) {
            var mod = !test && (bits >> i & 1) == 1;
            _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
          }
          for (var i = 0; i < 18; i += 1) {
            var mod = !test && (bits >> i & 1) == 1;
            _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
          }
        };
        var setupTypeInfo = function(test, maskPattern) {
          var data = _errorCorrectionLevel << 3 | maskPattern;
          var bits = QRUtil.getBCHTypeInfo(data);
          for (var i = 0; i < 15; i += 1) {
            var mod = !test && (bits >> i & 1) == 1;
            if (i < 6) {
              _modules[i][8] = mod;
            } else if (i < 8) {
              _modules[i + 1][8] = mod;
            } else {
              _modules[_moduleCount - 15 + i][8] = mod;
            }
          }
          for (var i = 0; i < 15; i += 1) {
            var mod = !test && (bits >> i & 1) == 1;
            if (i < 8) {
              _modules[8][_moduleCount - i - 1] = mod;
            } else if (i < 9) {
              _modules[8][15 - i - 1 + 1] = mod;
            } else {
              _modules[8][15 - i - 1] = mod;
            }
          }
          _modules[_moduleCount - 8][8] = !test;
        };
        var mapData = function(data, maskPattern) {
          var inc = -1;
          var row = _moduleCount - 1;
          var bitIndex = 7;
          var byteIndex = 0;
          var maskFunc = QRUtil.getMaskFunction(maskPattern);
          for (var col = _moduleCount - 1; col > 0; col -= 2) {
            if (col == 6) col -= 1;
            while (true) {
              for (var c = 0; c < 2; c += 1) {
                if (_modules[row][col - c] == null) {
                  var dark = false;
                  if (byteIndex < data.length) {
                    dark = (data[byteIndex] >>> bitIndex & 1) == 1;
                  }
                  var mask = maskFunc(row, col - c);
                  if (mask) {
                    dark = !dark;
                  }
                  _modules[row][col - c] = dark;
                  bitIndex -= 1;
                  if (bitIndex == -1) {
                    byteIndex += 1;
                    bitIndex = 7;
                  }
                }
              }
              row += inc;
              if (row < 0 || _moduleCount <= row) {
                row -= inc;
                inc = -inc;
                break;
              }
            }
          }
        };
        var createBytes = function(buffer, rsBlocks) {
          var offset = 0;
          var maxDcCount = 0;
          var maxEcCount = 0;
          var dcdata = new Array(rsBlocks.length);
          var ecdata = new Array(rsBlocks.length);
          for (var r = 0; r < rsBlocks.length; r += 1) {
            var dcCount = rsBlocks[r].dataCount;
            var ecCount = rsBlocks[r].totalCount - dcCount;
            maxDcCount = Math.max(maxDcCount, dcCount);
            maxEcCount = Math.max(maxEcCount, ecCount);
            dcdata[r] = new Array(dcCount);
            for (var i = 0; i < dcdata[r].length; i += 1) {
              dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
            }
            offset += dcCount;
            var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
            var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
            var modPoly = rawPoly.mod(rsPoly);
            ecdata[r] = new Array(rsPoly.getLength() - 1);
            for (var i = 0; i < ecdata[r].length; i += 1) {
              var modIndex = i + modPoly.getLength() - ecdata[r].length;
              ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
            }
          }
          var totalCodeCount = 0;
          for (var i = 0; i < rsBlocks.length; i += 1) {
            totalCodeCount += rsBlocks[i].totalCount;
          }
          var data = new Array(totalCodeCount);
          var index = 0;
          for (var i = 0; i < maxDcCount; i += 1) {
            for (var r = 0; r < rsBlocks.length; r += 1) {
              if (i < dcdata[r].length) {
                data[index] = dcdata[r][i];
                index += 1;
              }
            }
          }
          for (var i = 0; i < maxEcCount; i += 1) {
            for (var r = 0; r < rsBlocks.length; r += 1) {
              if (i < ecdata[r].length) {
                data[index] = ecdata[r][i];
                index += 1;
              }
            }
          }
          return data;
        };
        var createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
          var buffer = qrBitBuffer();
          for (var i = 0; i < dataList.length; i += 1) {
            var data = dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
            data.write(buffer);
          }
          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i += 1) {
            totalDataCount += rsBlocks[i].dataCount;
          }
          if (buffer.getLengthInBits() > totalDataCount * 8) {
            throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
          }
          if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
            buffer.put(0, 4);
          }
          while (buffer.getLengthInBits() % 8 != 0) {
            buffer.putBit(false);
          }
          while (true) {
            if (buffer.getLengthInBits() >= totalDataCount * 8) {
              break;
            }
            buffer.put(PAD0, 8);
            if (buffer.getLengthInBits() >= totalDataCount * 8) {
              break;
            }
            buffer.put(PAD1, 8);
          }
          return createBytes(buffer, rsBlocks);
        };
        _this.addData = function(data, mode) {
          mode = mode || "Byte";
          var newData = null;
          switch (mode) {
            case "Numeric":
              newData = qrNumber(data);
              break;
            case "Alphanumeric":
              newData = qrAlphaNum(data);
              break;
            case "Byte":
              newData = qr8BitByte(data);
              break;
            case "Kanji":
              newData = qrKanji(data);
              break;
            default:
              throw "mode:" + mode;
          }
          _dataList.push(newData);
          _dataCache = null;
        };
        _this.isDark = function(row, col) {
          if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
            throw row + "," + col;
          }
          return _modules[row][col];
        };
        _this.getModuleCount = function() {
          return _moduleCount;
        };
        _this.make = function() {
          if (_typeNumber < 1) {
            var typeNumber2 = 1;
            for (; typeNumber2 < 40; typeNumber2++) {
              var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
              var buffer = qrBitBuffer();
              for (var i = 0; i < _dataList.length; i++) {
                var data = _dataList[i];
                buffer.put(data.getMode(), 4);
                buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
                data.write(buffer);
              }
              var totalDataCount = 0;
              for (var i = 0; i < rsBlocks.length; i++) {
                totalDataCount += rsBlocks[i].dataCount;
              }
              if (buffer.getLengthInBits() <= totalDataCount * 8) {
                break;
              }
            }
            _typeNumber = typeNumber2;
          }
          makeImpl(false, getBestMaskPattern());
        };
        _this.createTableTag = function(cellSize, margin) {
          cellSize = cellSize || 2;
          margin = typeof margin == "undefined" ? cellSize * 4 : margin;
          var qrHtml = "";
          qrHtml += '<table style="';
          qrHtml += " border-width: 0px; border-style: none;";
          qrHtml += " border-collapse: collapse;";
          qrHtml += " padding: 0px; margin: " + margin + "px;";
          qrHtml += '">';
          qrHtml += "<tbody>";
          for (var r = 0; r < _this.getModuleCount(); r += 1) {
            qrHtml += "<tr>";
            for (var c = 0; c < _this.getModuleCount(); c += 1) {
              qrHtml += '<td style="';
              qrHtml += " border-width: 0px; border-style: none;";
              qrHtml += " border-collapse: collapse;";
              qrHtml += " padding: 0px; margin: 0px;";
              qrHtml += " width: " + cellSize + "px;";
              qrHtml += " height: " + cellSize + "px;";
              qrHtml += " background-color: ";
              qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
              qrHtml += ";";
              qrHtml += '"/>';
            }
            qrHtml += "</tr>";
          }
          qrHtml += "</tbody>";
          qrHtml += "</table>";
          return qrHtml;
        };
        _this.createSvgTag = function(cellSize, margin, alt, title) {
          var opts = {};
          if (typeof arguments[0] == "object") {
            opts = arguments[0];
            cellSize = opts.cellSize;
            margin = opts.margin;
            alt = opts.alt;
            title = opts.title;
          }
          cellSize = cellSize || 2;
          margin = typeof margin == "undefined" ? cellSize * 4 : margin;
          alt = typeof alt === "string" ? { text: alt } : alt || {};
          alt.text = alt.text || null;
          alt.id = alt.text ? alt.id || "qrcode-description" : null;
          title = typeof title === "string" ? { text: title } : title || {};
          title.text = title.text || null;
          title.id = title.text ? title.id || "qrcode-title" : null;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var c, mc, r, mr, qrSvg = "", rect;
          rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
          qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
          qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
          qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
          qrSvg += ' preserveAspectRatio="xMinYMin meet"';
          qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
          qrSvg += ">";
          qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
          qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
          qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
          qrSvg += '<path d="';
          for (r = 0; r < _this.getModuleCount(); r += 1) {
            mr = r * cellSize + margin;
            for (c = 0; c < _this.getModuleCount(); c += 1) {
              if (_this.isDark(r, c)) {
                mc = c * cellSize + margin;
                qrSvg += "M" + mc + "," + mr + rect;
              }
            }
          }
          qrSvg += '" stroke="transparent" fill="black"/>';
          qrSvg += "</svg>";
          return qrSvg;
        };
        _this.createDataURL = function(cellSize, margin) {
          cellSize = cellSize || 2;
          margin = typeof margin == "undefined" ? cellSize * 4 : margin;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var min = margin;
          var max = size - margin;
          return createDataURL(size, size, function(x, y) {
            if (min <= x && x < max && min <= y && y < max) {
              var c = Math.floor((x - min) / cellSize);
              var r = Math.floor((y - min) / cellSize);
              return _this.isDark(r, c) ? 0 : 1;
            } else {
              return 1;
            }
          });
        };
        _this.createImgTag = function(cellSize, margin, alt) {
          cellSize = cellSize || 2;
          margin = typeof margin == "undefined" ? cellSize * 4 : margin;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var img = "";
          img += "<img";
          img += ' src="';
          img += _this.createDataURL(cellSize, margin);
          img += '"';
          img += ' width="';
          img += size;
          img += '"';
          img += ' height="';
          img += size;
          img += '"';
          if (alt) {
            img += ' alt="';
            img += escapeXml(alt);
            img += '"';
          }
          img += "/>";
          return img;
        };
        var escapeXml = function(s) {
          var escaped = "";
          for (var i = 0; i < s.length; i += 1) {
            var c = s.charAt(i);
            switch (c) {
              case "<":
                escaped += "&lt;";
                break;
              case ">":
                escaped += "&gt;";
                break;
              case "&":
                escaped += "&amp;";
                break;
              case '"':
                escaped += "&quot;";
                break;
              default:
                escaped += c;
                break;
            }
          }
          return escaped;
        };
        var _createHalfASCII = function(margin) {
          var cellSize = 1;
          margin = typeof margin == "undefined" ? cellSize * 2 : margin;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var min = margin;
          var max = size - margin;
          var y, x, r1, r2, p;
          var blocks = {
            "\u2588\u2588": "\u2588",
            "\u2588 ": "\u2580",
            " \u2588": "\u2584",
            "  ": " "
          };
          var blocksLastLineNoMargin = {
            "\u2588\u2588": "\u2580",
            "\u2588 ": "\u2580",
            " \u2588": " ",
            "  ": " "
          };
          var ascii = "";
          for (y = 0; y < size; y += 2) {
            r1 = Math.floor((y - min) / cellSize);
            r2 = Math.floor((y + 1 - min) / cellSize);
            for (x = 0; x < size; x += 1) {
              p = "\u2588";
              if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
                p = " ";
              }
              if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
                p += " ";
              } else {
                p += "\u2588";
              }
              ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
            }
            ascii += "\n";
          }
          if (size % 2 && margin > 0) {
            return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("\u2580");
          }
          return ascii.substring(0, ascii.length - 1);
        };
        _this.createASCII = function(cellSize, margin) {
          cellSize = cellSize || 1;
          if (cellSize < 2) {
            return _createHalfASCII(margin);
          }
          cellSize -= 1;
          margin = typeof margin == "undefined" ? cellSize * 2 : margin;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var min = margin;
          var max = size - margin;
          var y, x, r, p;
          var white = Array(cellSize + 1).join("\u2588\u2588");
          var black = Array(cellSize + 1).join("  ");
          var ascii = "";
          var line = "";
          for (y = 0; y < size; y += 1) {
            r = Math.floor((y - min) / cellSize);
            line = "";
            for (x = 0; x < size; x += 1) {
              p = 1;
              if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
                p = 0;
              }
              line += p ? white : black;
            }
            for (r = 0; r < cellSize; r += 1) {
              ascii += line + "\n";
            }
          }
          return ascii.substring(0, ascii.length - 1);
        };
        _this.renderTo2dContext = function(context, cellSize) {
          cellSize = cellSize || 2;
          var length = _this.getModuleCount();
          for (var row = 0; row < length; row++) {
            for (var col = 0; col < length; col++) {
              context.fillStyle = _this.isDark(row, col) ? "black" : "white";
              context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
            }
          }
        };
        return _this;
      };
      qrcode2.stringToBytesFuncs = {
        "default": function(s) {
          var bytes = [];
          for (var i = 0; i < s.length; i += 1) {
            var c = s.charCodeAt(i);
            bytes.push(c & 255);
          }
          return bytes;
        }
      };
      qrcode2.stringToBytes = qrcode2.stringToBytesFuncs["default"];
      qrcode2.createStringToBytes = function(unicodeData, numChars) {
        var unicodeMap = (function() {
          var bin = base64DecodeInputStream(unicodeData);
          var read = function() {
            var b = bin.read();
            if (b == -1) throw "eof";
            return b;
          };
          var count = 0;
          var unicodeMap2 = {};
          while (true) {
            var b0 = bin.read();
            if (b0 == -1) break;
            var b1 = read();
            var b2 = read();
            var b3 = read();
            var k = String.fromCharCode(b0 << 8 | b1);
            var v = b2 << 8 | b3;
            unicodeMap2[k] = v;
            count += 1;
          }
          if (count != numChars) {
            throw count + " != " + numChars;
          }
          return unicodeMap2;
        })();
        var unknownChar = "?".charCodeAt(0);
        return function(s) {
          var bytes = [];
          for (var i = 0; i < s.length; i += 1) {
            var c = s.charCodeAt(i);
            if (c < 128) {
              bytes.push(c);
            } else {
              var b = unicodeMap[s.charAt(i)];
              if (typeof b == "number") {
                if ((b & 255) == b) {
                  bytes.push(b);
                } else {
                  bytes.push(b >>> 8);
                  bytes.push(b & 255);
                }
              } else {
                bytes.push(unknownChar);
              }
            }
          }
          return bytes;
        };
      };
      var QRMode = {
        MODE_NUMBER: 1 << 0,
        MODE_ALPHA_NUM: 1 << 1,
        MODE_8BIT_BYTE: 1 << 2,
        MODE_KANJI: 1 << 3
      };
      var QRErrorCorrectionLevel = {
        L: 1,
        M: 0,
        Q: 3,
        H: 2
      };
      var QRMaskPattern = {
        PATTERN000: 0,
        PATTERN001: 1,
        PATTERN010: 2,
        PATTERN011: 3,
        PATTERN100: 4,
        PATTERN101: 5,
        PATTERN110: 6,
        PATTERN111: 7
      };
      var QRUtil = (function() {
        var PATTERN_POSITION_TABLE = [
          [],
          [6, 18],
          [6, 22],
          [6, 26],
          [6, 30],
          [6, 34],
          [6, 22, 38],
          [6, 24, 42],
          [6, 26, 46],
          [6, 28, 50],
          [6, 30, 54],
          [6, 32, 58],
          [6, 34, 62],
          [6, 26, 46, 66],
          [6, 26, 48, 70],
          [6, 26, 50, 74],
          [6, 30, 54, 78],
          [6, 30, 56, 82],
          [6, 30, 58, 86],
          [6, 34, 62, 90],
          [6, 28, 50, 72, 94],
          [6, 26, 50, 74, 98],
          [6, 30, 54, 78, 102],
          [6, 28, 54, 80, 106],
          [6, 32, 58, 84, 110],
          [6, 30, 58, 86, 114],
          [6, 34, 62, 90, 118],
          [6, 26, 50, 74, 98, 122],
          [6, 30, 54, 78, 102, 126],
          [6, 26, 52, 78, 104, 130],
          [6, 30, 56, 82, 108, 134],
          [6, 34, 60, 86, 112, 138],
          [6, 30, 58, 86, 114, 142],
          [6, 34, 62, 90, 118, 146],
          [6, 30, 54, 78, 102, 126, 150],
          [6, 24, 50, 76, 102, 128, 154],
          [6, 28, 54, 80, 106, 132, 158],
          [6, 32, 58, 84, 110, 136, 162],
          [6, 26, 54, 82, 110, 138, 166],
          [6, 30, 58, 86, 114, 142, 170]
        ];
        var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
        var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
        var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
        var _this = {};
        var getBCHDigit = function(data) {
          var digit = 0;
          while (data != 0) {
            digit += 1;
            data >>>= 1;
          }
          return digit;
        };
        _this.getBCHTypeInfo = function(data) {
          var d = data << 10;
          while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
            d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
          }
          return (data << 10 | d) ^ G15_MASK;
        };
        _this.getBCHTypeNumber = function(data) {
          var d = data << 12;
          while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
            d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
          }
          return data << 12 | d;
        };
        _this.getPatternPosition = function(typeNumber) {
          return PATTERN_POSITION_TABLE[typeNumber - 1];
        };
        _this.getMaskFunction = function(maskPattern) {
          switch (maskPattern) {
            case QRMaskPattern.PATTERN000:
              return function(i, j) {
                return (i + j) % 2 == 0;
              };
            case QRMaskPattern.PATTERN001:
              return function(i, j) {
                return i % 2 == 0;
              };
            case QRMaskPattern.PATTERN010:
              return function(i, j) {
                return j % 3 == 0;
              };
            case QRMaskPattern.PATTERN011:
              return function(i, j) {
                return (i + j) % 3 == 0;
              };
            case QRMaskPattern.PATTERN100:
              return function(i, j) {
                return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
              };
            case QRMaskPattern.PATTERN101:
              return function(i, j) {
                return i * j % 2 + i * j % 3 == 0;
              };
            case QRMaskPattern.PATTERN110:
              return function(i, j) {
                return (i * j % 2 + i * j % 3) % 2 == 0;
              };
            case QRMaskPattern.PATTERN111:
              return function(i, j) {
                return (i * j % 3 + (i + j) % 2) % 2 == 0;
              };
            default:
              throw "bad maskPattern:" + maskPattern;
          }
        };
        _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
          var a = qrPolynomial([1], 0);
          for (var i = 0; i < errorCorrectLength; i += 1) {
            a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
          }
          return a;
        };
        _this.getLengthInBits = function(mode, type) {
          if (1 <= type && type < 10) {
            switch (mode) {
              case QRMode.MODE_NUMBER:
                return 10;
              case QRMode.MODE_ALPHA_NUM:
                return 9;
              case QRMode.MODE_8BIT_BYTE:
                return 8;
              case QRMode.MODE_KANJI:
                return 8;
              default:
                throw "mode:" + mode;
            }
          } else if (type < 27) {
            switch (mode) {
              case QRMode.MODE_NUMBER:
                return 12;
              case QRMode.MODE_ALPHA_NUM:
                return 11;
              case QRMode.MODE_8BIT_BYTE:
                return 16;
              case QRMode.MODE_KANJI:
                return 10;
              default:
                throw "mode:" + mode;
            }
          } else if (type < 41) {
            switch (mode) {
              case QRMode.MODE_NUMBER:
                return 14;
              case QRMode.MODE_ALPHA_NUM:
                return 13;
              case QRMode.MODE_8BIT_BYTE:
                return 16;
              case QRMode.MODE_KANJI:
                return 12;
              default:
                throw "mode:" + mode;
            }
          } else {
            throw "type:" + type;
          }
        };
        _this.getLostPoint = function(qrcode3) {
          var moduleCount = qrcode3.getModuleCount();
          var lostPoint = 0;
          for (var row = 0; row < moduleCount; row += 1) {
            for (var col = 0; col < moduleCount; col += 1) {
              var sameCount = 0;
              var dark = qrcode3.isDark(row, col);
              for (var r = -1; r <= 1; r += 1) {
                if (row + r < 0 || moduleCount <= row + r) {
                  continue;
                }
                for (var c = -1; c <= 1; c += 1) {
                  if (col + c < 0 || moduleCount <= col + c) {
                    continue;
                  }
                  if (r == 0 && c == 0) {
                    continue;
                  }
                  if (dark == qrcode3.isDark(row + r, col + c)) {
                    sameCount += 1;
                  }
                }
              }
              if (sameCount > 5) {
                lostPoint += 3 + sameCount - 5;
              }
            }
          }
          ;
          for (var row = 0; row < moduleCount - 1; row += 1) {
            for (var col = 0; col < moduleCount - 1; col += 1) {
              var count = 0;
              if (qrcode3.isDark(row, col)) count += 1;
              if (qrcode3.isDark(row + 1, col)) count += 1;
              if (qrcode3.isDark(row, col + 1)) count += 1;
              if (qrcode3.isDark(row + 1, col + 1)) count += 1;
              if (count == 0 || count == 4) {
                lostPoint += 3;
              }
            }
          }
          for (var row = 0; row < moduleCount; row += 1) {
            for (var col = 0; col < moduleCount - 6; col += 1) {
              if (qrcode3.isDark(row, col) && !qrcode3.isDark(row, col + 1) && qrcode3.isDark(row, col + 2) && qrcode3.isDark(row, col + 3) && qrcode3.isDark(row, col + 4) && !qrcode3.isDark(row, col + 5) && qrcode3.isDark(row, col + 6)) {
                lostPoint += 40;
              }
            }
          }
          for (var col = 0; col < moduleCount; col += 1) {
            for (var row = 0; row < moduleCount - 6; row += 1) {
              if (qrcode3.isDark(row, col) && !qrcode3.isDark(row + 1, col) && qrcode3.isDark(row + 2, col) && qrcode3.isDark(row + 3, col) && qrcode3.isDark(row + 4, col) && !qrcode3.isDark(row + 5, col) && qrcode3.isDark(row + 6, col)) {
                lostPoint += 40;
              }
            }
          }
          var darkCount = 0;
          for (var col = 0; col < moduleCount; col += 1) {
            for (var row = 0; row < moduleCount; row += 1) {
              if (qrcode3.isDark(row, col)) {
                darkCount += 1;
              }
            }
          }
          var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
          lostPoint += ratio * 10;
          return lostPoint;
        };
        return _this;
      })();
      var QRMath = (function() {
        var EXP_TABLE = new Array(256);
        var LOG_TABLE = new Array(256);
        for (var i = 0; i < 8; i += 1) {
          EXP_TABLE[i] = 1 << i;
        }
        for (var i = 8; i < 256; i += 1) {
          EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
        }
        for (var i = 0; i < 255; i += 1) {
          LOG_TABLE[EXP_TABLE[i]] = i;
        }
        var _this = {};
        _this.glog = function(n) {
          if (n < 1) {
            throw "glog(" + n + ")";
          }
          return LOG_TABLE[n];
        };
        _this.gexp = function(n) {
          while (n < 0) {
            n += 255;
          }
          while (n >= 256) {
            n -= 255;
          }
          return EXP_TABLE[n];
        };
        return _this;
      })();
      function qrPolynomial(num, shift) {
        if (typeof num.length == "undefined") {
          throw num.length + "/" + shift;
        }
        var _num = (function() {
          var offset = 0;
          while (offset < num.length && num[offset] == 0) {
            offset += 1;
          }
          var _num2 = new Array(num.length - offset + shift);
          for (var i = 0; i < num.length - offset; i += 1) {
            _num2[i] = num[i + offset];
          }
          return _num2;
        })();
        var _this = {};
        _this.getAt = function(index) {
          return _num[index];
        };
        _this.getLength = function() {
          return _num.length;
        };
        _this.multiply = function(e) {
          var num2 = new Array(_this.getLength() + e.getLength() - 1);
          for (var i = 0; i < _this.getLength(); i += 1) {
            for (var j = 0; j < e.getLength(); j += 1) {
              num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
            }
          }
          return qrPolynomial(num2, 0);
        };
        _this.mod = function(e) {
          if (_this.getLength() - e.getLength() < 0) {
            return _this;
          }
          var ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
          var num2 = new Array(_this.getLength());
          for (var i = 0; i < _this.getLength(); i += 1) {
            num2[i] = _this.getAt(i);
          }
          for (var i = 0; i < e.getLength(); i += 1) {
            num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
          }
          return qrPolynomial(num2, 0).mod(e);
        };
        return _this;
      }
      ;
      var QRRSBlock = (function() {
        var RS_BLOCK_TABLE = [
          // L
          // M
          // Q
          // H
          // 1
          [1, 26, 19],
          [1, 26, 16],
          [1, 26, 13],
          [1, 26, 9],
          // 2
          [1, 44, 34],
          [1, 44, 28],
          [1, 44, 22],
          [1, 44, 16],
          // 3
          [1, 70, 55],
          [1, 70, 44],
          [2, 35, 17],
          [2, 35, 13],
          // 4
          [1, 100, 80],
          [2, 50, 32],
          [2, 50, 24],
          [4, 25, 9],
          // 5
          [1, 134, 108],
          [2, 67, 43],
          [2, 33, 15, 2, 34, 16],
          [2, 33, 11, 2, 34, 12],
          // 6
          [2, 86, 68],
          [4, 43, 27],
          [4, 43, 19],
          [4, 43, 15],
          // 7
          [2, 98, 78],
          [4, 49, 31],
          [2, 32, 14, 4, 33, 15],
          [4, 39, 13, 1, 40, 14],
          // 8
          [2, 121, 97],
          [2, 60, 38, 2, 61, 39],
          [4, 40, 18, 2, 41, 19],
          [4, 40, 14, 2, 41, 15],
          // 9
          [2, 146, 116],
          [3, 58, 36, 2, 59, 37],
          [4, 36, 16, 4, 37, 17],
          [4, 36, 12, 4, 37, 13],
          // 10
          [2, 86, 68, 2, 87, 69],
          [4, 69, 43, 1, 70, 44],
          [6, 43, 19, 2, 44, 20],
          [6, 43, 15, 2, 44, 16],
          // 11
          [4, 101, 81],
          [1, 80, 50, 4, 81, 51],
          [4, 50, 22, 4, 51, 23],
          [3, 36, 12, 8, 37, 13],
          // 12
          [2, 116, 92, 2, 117, 93],
          [6, 58, 36, 2, 59, 37],
          [4, 46, 20, 6, 47, 21],
          [7, 42, 14, 4, 43, 15],
          // 13
          [4, 133, 107],
          [8, 59, 37, 1, 60, 38],
          [8, 44, 20, 4, 45, 21],
          [12, 33, 11, 4, 34, 12],
          // 14
          [3, 145, 115, 1, 146, 116],
          [4, 64, 40, 5, 65, 41],
          [11, 36, 16, 5, 37, 17],
          [11, 36, 12, 5, 37, 13],
          // 15
          [5, 109, 87, 1, 110, 88],
          [5, 65, 41, 5, 66, 42],
          [5, 54, 24, 7, 55, 25],
          [11, 36, 12, 7, 37, 13],
          // 16
          [5, 122, 98, 1, 123, 99],
          [7, 73, 45, 3, 74, 46],
          [15, 43, 19, 2, 44, 20],
          [3, 45, 15, 13, 46, 16],
          // 17
          [1, 135, 107, 5, 136, 108],
          [10, 74, 46, 1, 75, 47],
          [1, 50, 22, 15, 51, 23],
          [2, 42, 14, 17, 43, 15],
          // 18
          [5, 150, 120, 1, 151, 121],
          [9, 69, 43, 4, 70, 44],
          [17, 50, 22, 1, 51, 23],
          [2, 42, 14, 19, 43, 15],
          // 19
          [3, 141, 113, 4, 142, 114],
          [3, 70, 44, 11, 71, 45],
          [17, 47, 21, 4, 48, 22],
          [9, 39, 13, 16, 40, 14],
          // 20
          [3, 135, 107, 5, 136, 108],
          [3, 67, 41, 13, 68, 42],
          [15, 54, 24, 5, 55, 25],
          [15, 43, 15, 10, 44, 16],
          // 21
          [4, 144, 116, 4, 145, 117],
          [17, 68, 42],
          [17, 50, 22, 6, 51, 23],
          [19, 46, 16, 6, 47, 17],
          // 22
          [2, 139, 111, 7, 140, 112],
          [17, 74, 46],
          [7, 54, 24, 16, 55, 25],
          [34, 37, 13],
          // 23
          [4, 151, 121, 5, 152, 122],
          [4, 75, 47, 14, 76, 48],
          [11, 54, 24, 14, 55, 25],
          [16, 45, 15, 14, 46, 16],
          // 24
          [6, 147, 117, 4, 148, 118],
          [6, 73, 45, 14, 74, 46],
          [11, 54, 24, 16, 55, 25],
          [30, 46, 16, 2, 47, 17],
          // 25
          [8, 132, 106, 4, 133, 107],
          [8, 75, 47, 13, 76, 48],
          [7, 54, 24, 22, 55, 25],
          [22, 45, 15, 13, 46, 16],
          // 26
          [10, 142, 114, 2, 143, 115],
          [19, 74, 46, 4, 75, 47],
          [28, 50, 22, 6, 51, 23],
          [33, 46, 16, 4, 47, 17],
          // 27
          [8, 152, 122, 4, 153, 123],
          [22, 73, 45, 3, 74, 46],
          [8, 53, 23, 26, 54, 24],
          [12, 45, 15, 28, 46, 16],
          // 28
          [3, 147, 117, 10, 148, 118],
          [3, 73, 45, 23, 74, 46],
          [4, 54, 24, 31, 55, 25],
          [11, 45, 15, 31, 46, 16],
          // 29
          [7, 146, 116, 7, 147, 117],
          [21, 73, 45, 7, 74, 46],
          [1, 53, 23, 37, 54, 24],
          [19, 45, 15, 26, 46, 16],
          // 30
          [5, 145, 115, 10, 146, 116],
          [19, 75, 47, 10, 76, 48],
          [15, 54, 24, 25, 55, 25],
          [23, 45, 15, 25, 46, 16],
          // 31
          [13, 145, 115, 3, 146, 116],
          [2, 74, 46, 29, 75, 47],
          [42, 54, 24, 1, 55, 25],
          [23, 45, 15, 28, 46, 16],
          // 32
          [17, 145, 115],
          [10, 74, 46, 23, 75, 47],
          [10, 54, 24, 35, 55, 25],
          [19, 45, 15, 35, 46, 16],
          // 33
          [17, 145, 115, 1, 146, 116],
          [14, 74, 46, 21, 75, 47],
          [29, 54, 24, 19, 55, 25],
          [11, 45, 15, 46, 46, 16],
          // 34
          [13, 145, 115, 6, 146, 116],
          [14, 74, 46, 23, 75, 47],
          [44, 54, 24, 7, 55, 25],
          [59, 46, 16, 1, 47, 17],
          // 35
          [12, 151, 121, 7, 152, 122],
          [12, 75, 47, 26, 76, 48],
          [39, 54, 24, 14, 55, 25],
          [22, 45, 15, 41, 46, 16],
          // 36
          [6, 151, 121, 14, 152, 122],
          [6, 75, 47, 34, 76, 48],
          [46, 54, 24, 10, 55, 25],
          [2, 45, 15, 64, 46, 16],
          // 37
          [17, 152, 122, 4, 153, 123],
          [29, 74, 46, 14, 75, 47],
          [49, 54, 24, 10, 55, 25],
          [24, 45, 15, 46, 46, 16],
          // 38
          [4, 152, 122, 18, 153, 123],
          [13, 74, 46, 32, 75, 47],
          [48, 54, 24, 14, 55, 25],
          [42, 45, 15, 32, 46, 16],
          // 39
          [20, 147, 117, 4, 148, 118],
          [40, 75, 47, 7, 76, 48],
          [43, 54, 24, 22, 55, 25],
          [10, 45, 15, 67, 46, 16],
          // 40
          [19, 148, 118, 6, 149, 119],
          [18, 75, 47, 31, 76, 48],
          [34, 54, 24, 34, 55, 25],
          [20, 45, 15, 61, 46, 16]
        ];
        var qrRSBlock = function(totalCount, dataCount) {
          var _this2 = {};
          _this2.totalCount = totalCount;
          _this2.dataCount = dataCount;
          return _this2;
        };
        var _this = {};
        var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
          switch (errorCorrectionLevel) {
            case QRErrorCorrectionLevel.L:
              return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
            case QRErrorCorrectionLevel.M:
              return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
            case QRErrorCorrectionLevel.Q:
              return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
            case QRErrorCorrectionLevel.H:
              return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
            default:
              return void 0;
          }
        };
        _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
          var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
          if (typeof rsBlock == "undefined") {
            throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
          }
          var length = rsBlock.length / 3;
          var list = [];
          for (var i = 0; i < length; i += 1) {
            var count = rsBlock[i * 3 + 0];
            var totalCount = rsBlock[i * 3 + 1];
            var dataCount = rsBlock[i * 3 + 2];
            for (var j = 0; j < count; j += 1) {
              list.push(qrRSBlock(totalCount, dataCount));
            }
          }
          return list;
        };
        return _this;
      })();
      var qrBitBuffer = function() {
        var _buffer = [];
        var _length = 0;
        var _this = {};
        _this.getBuffer = function() {
          return _buffer;
        };
        _this.getAt = function(index) {
          var bufIndex = Math.floor(index / 8);
          return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
        };
        _this.put = function(num, length) {
          for (var i = 0; i < length; i += 1) {
            _this.putBit((num >>> length - i - 1 & 1) == 1);
          }
        };
        _this.getLengthInBits = function() {
          return _length;
        };
        _this.putBit = function(bit) {
          var bufIndex = Math.floor(_length / 8);
          if (_buffer.length <= bufIndex) {
            _buffer.push(0);
          }
          if (bit) {
            _buffer[bufIndex] |= 128 >>> _length % 8;
          }
          _length += 1;
        };
        return _this;
      };
      var qrNumber = function(data) {
        var _mode = QRMode.MODE_NUMBER;
        var _data = data;
        var _this = {};
        _this.getMode = function() {
          return _mode;
        };
        _this.getLength = function(buffer) {
          return _data.length;
        };
        _this.write = function(buffer) {
          var data2 = _data;
          var i = 0;
          while (i + 2 < data2.length) {
            buffer.put(strToNum(data2.substring(i, i + 3)), 10);
            i += 3;
          }
          if (i < data2.length) {
            if (data2.length - i == 1) {
              buffer.put(strToNum(data2.substring(i, i + 1)), 4);
            } else if (data2.length - i == 2) {
              buffer.put(strToNum(data2.substring(i, i + 2)), 7);
            }
          }
        };
        var strToNum = function(s) {
          var num = 0;
          for (var i = 0; i < s.length; i += 1) {
            num = num * 10 + chatToNum(s.charAt(i));
          }
          return num;
        };
        var chatToNum = function(c) {
          if ("0" <= c && c <= "9") {
            return c.charCodeAt(0) - "0".charCodeAt(0);
          }
          throw "illegal char :" + c;
        };
        return _this;
      };
      var qrAlphaNum = function(data) {
        var _mode = QRMode.MODE_ALPHA_NUM;
        var _data = data;
        var _this = {};
        _this.getMode = function() {
          return _mode;
        };
        _this.getLength = function(buffer) {
          return _data.length;
        };
        _this.write = function(buffer) {
          var s = _data;
          var i = 0;
          while (i + 1 < s.length) {
            buffer.put(
              getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
              11
            );
            i += 2;
          }
          if (i < s.length) {
            buffer.put(getCode(s.charAt(i)), 6);
          }
        };
        var getCode = function(c) {
          if ("0" <= c && c <= "9") {
            return c.charCodeAt(0) - "0".charCodeAt(0);
          } else if ("A" <= c && c <= "Z") {
            return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
          } else {
            switch (c) {
              case " ":
                return 36;
              case "$":
                return 37;
              case "%":
                return 38;
              case "*":
                return 39;
              case "+":
                return 40;
              case "-":
                return 41;
              case ".":
                return 42;
              case "/":
                return 43;
              case ":":
                return 44;
              default:
                throw "illegal char :" + c;
            }
          }
        };
        return _this;
      };
      var qr8BitByte = function(data) {
        var _mode = QRMode.MODE_8BIT_BYTE;
        var _data = data;
        var _bytes = qrcode2.stringToBytes(data);
        var _this = {};
        _this.getMode = function() {
          return _mode;
        };
        _this.getLength = function(buffer) {
          return _bytes.length;
        };
        _this.write = function(buffer) {
          for (var i = 0; i < _bytes.length; i += 1) {
            buffer.put(_bytes[i], 8);
          }
        };
        return _this;
      };
      var qrKanji = function(data) {
        var _mode = QRMode.MODE_KANJI;
        var _data = data;
        var stringToBytes = qrcode2.stringToBytesFuncs["SJIS"];
        if (!stringToBytes) {
          throw "sjis not supported.";
        }
        !(function(c, code) {
          var test = stringToBytes(c);
          if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
            throw "sjis not supported.";
          }
        })("\u53CB", 38726);
        var _bytes = stringToBytes(data);
        var _this = {};
        _this.getMode = function() {
          return _mode;
        };
        _this.getLength = function(buffer) {
          return ~~(_bytes.length / 2);
        };
        _this.write = function(buffer) {
          var data2 = _bytes;
          var i = 0;
          while (i + 1 < data2.length) {
            var c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
            if (33088 <= c && c <= 40956) {
              c -= 33088;
            } else if (57408 <= c && c <= 60351) {
              c -= 49472;
            } else {
              throw "illegal char at " + (i + 1) + "/" + c;
            }
            c = (c >>> 8 & 255) * 192 + (c & 255);
            buffer.put(c, 13);
            i += 2;
          }
          if (i < data2.length) {
            throw "illegal char at " + (i + 1);
          }
        };
        return _this;
      };
      var byteArrayOutputStream = function() {
        var _bytes = [];
        var _this = {};
        _this.writeByte = function(b) {
          _bytes.push(b & 255);
        };
        _this.writeShort = function(i) {
          _this.writeByte(i);
          _this.writeByte(i >>> 8);
        };
        _this.writeBytes = function(b, off, len) {
          off = off || 0;
          len = len || b.length;
          for (var i = 0; i < len; i += 1) {
            _this.writeByte(b[i + off]);
          }
        };
        _this.writeString = function(s) {
          for (var i = 0; i < s.length; i += 1) {
            _this.writeByte(s.charCodeAt(i));
          }
        };
        _this.toByteArray = function() {
          return _bytes;
        };
        _this.toString = function() {
          var s = "";
          s += "[";
          for (var i = 0; i < _bytes.length; i += 1) {
            if (i > 0) {
              s += ",";
            }
            s += _bytes[i];
          }
          s += "]";
          return s;
        };
        return _this;
      };
      var base64EncodeOutputStream = function() {
        var _buffer = 0;
        var _buflen = 0;
        var _length = 0;
        var _base64 = "";
        var _this = {};
        var writeEncoded = function(b) {
          _base64 += String.fromCharCode(encode(b & 63));
        };
        var encode = function(n) {
          if (n < 0) {
          } else if (n < 26) {
            return 65 + n;
          } else if (n < 52) {
            return 97 + (n - 26);
          } else if (n < 62) {
            return 48 + (n - 52);
          } else if (n == 62) {
            return 43;
          } else if (n == 63) {
            return 47;
          }
          throw "n:" + n;
        };
        _this.writeByte = function(n) {
          _buffer = _buffer << 8 | n & 255;
          _buflen += 8;
          _length += 1;
          while (_buflen >= 6) {
            writeEncoded(_buffer >>> _buflen - 6);
            _buflen -= 6;
          }
        };
        _this.flush = function() {
          if (_buflen > 0) {
            writeEncoded(_buffer << 6 - _buflen);
            _buffer = 0;
            _buflen = 0;
          }
          if (_length % 3 != 0) {
            var padlen = 3 - _length % 3;
            for (var i = 0; i < padlen; i += 1) {
              _base64 += "=";
            }
          }
        };
        _this.toString = function() {
          return _base64;
        };
        return _this;
      };
      var base64DecodeInputStream = function(str) {
        var _str = str;
        var _pos = 0;
        var _buffer = 0;
        var _buflen = 0;
        var _this = {};
        _this.read = function() {
          while (_buflen < 8) {
            if (_pos >= _str.length) {
              if (_buflen == 0) {
                return -1;
              }
              throw "unexpected end of file./" + _buflen;
            }
            var c = _str.charAt(_pos);
            _pos += 1;
            if (c == "=") {
              _buflen = 0;
              return -1;
            } else if (c.match(/^\s$/)) {
              continue;
            }
            _buffer = _buffer << 6 | decode(c.charCodeAt(0));
            _buflen += 6;
          }
          var n = _buffer >>> _buflen - 8 & 255;
          _buflen -= 8;
          return n;
        };
        var decode = function(c) {
          if (65 <= c && c <= 90) {
            return c - 65;
          } else if (97 <= c && c <= 122) {
            return c - 97 + 26;
          } else if (48 <= c && c <= 57) {
            return c - 48 + 52;
          } else if (c == 43) {
            return 62;
          } else if (c == 47) {
            return 63;
          } else {
            throw "c:" + c;
          }
        };
        return _this;
      };
      var gifImage = function(width, height) {
        var _width = width;
        var _height = height;
        var _data = new Array(width * height);
        var _this = {};
        _this.setPixel = function(x, y, pixel) {
          _data[y * _width + x] = pixel;
        };
        _this.write = function(out) {
          out.writeString("GIF87a");
          out.writeShort(_width);
          out.writeShort(_height);
          out.writeByte(128);
          out.writeByte(0);
          out.writeByte(0);
          out.writeByte(0);
          out.writeByte(0);
          out.writeByte(0);
          out.writeByte(255);
          out.writeByte(255);
          out.writeByte(255);
          out.writeString(",");
          out.writeShort(0);
          out.writeShort(0);
          out.writeShort(_width);
          out.writeShort(_height);
          out.writeByte(0);
          var lzwMinCodeSize = 2;
          var raster = getLZWRaster(lzwMinCodeSize);
          out.writeByte(lzwMinCodeSize);
          var offset = 0;
          while (raster.length - offset > 255) {
            out.writeByte(255);
            out.writeBytes(raster, offset, 255);
            offset += 255;
          }
          out.writeByte(raster.length - offset);
          out.writeBytes(raster, offset, raster.length - offset);
          out.writeByte(0);
          out.writeString(";");
        };
        var bitOutputStream = function(out) {
          var _out = out;
          var _bitLength = 0;
          var _bitBuffer = 0;
          var _this2 = {};
          _this2.write = function(data, length) {
            if (data >>> length != 0) {
              throw "length over";
            }
            while (_bitLength + length >= 8) {
              _out.writeByte(255 & (data << _bitLength | _bitBuffer));
              length -= 8 - _bitLength;
              data >>>= 8 - _bitLength;
              _bitBuffer = 0;
              _bitLength = 0;
            }
            _bitBuffer = data << _bitLength | _bitBuffer;
            _bitLength = _bitLength + length;
          };
          _this2.flush = function() {
            if (_bitLength > 0) {
              _out.writeByte(_bitBuffer);
            }
          };
          return _this2;
        };
        var getLZWRaster = function(lzwMinCodeSize) {
          var clearCode = 1 << lzwMinCodeSize;
          var endCode = (1 << lzwMinCodeSize) + 1;
          var bitLength = lzwMinCodeSize + 1;
          var table = lzwTable();
          for (var i = 0; i < clearCode; i += 1) {
            table.add(String.fromCharCode(i));
          }
          table.add(String.fromCharCode(clearCode));
          table.add(String.fromCharCode(endCode));
          var byteOut = byteArrayOutputStream();
          var bitOut = bitOutputStream(byteOut);
          bitOut.write(clearCode, bitLength);
          var dataIndex = 0;
          var s = String.fromCharCode(_data[dataIndex]);
          dataIndex += 1;
          while (dataIndex < _data.length) {
            var c = String.fromCharCode(_data[dataIndex]);
            dataIndex += 1;
            if (table.contains(s + c)) {
              s = s + c;
            } else {
              bitOut.write(table.indexOf(s), bitLength);
              if (table.size() < 4095) {
                if (table.size() == 1 << bitLength) {
                  bitLength += 1;
                }
                table.add(s + c);
              }
              s = c;
            }
          }
          bitOut.write(table.indexOf(s), bitLength);
          bitOut.write(endCode, bitLength);
          bitOut.flush();
          return byteOut.toByteArray();
        };
        var lzwTable = function() {
          var _map = {};
          var _size = 0;
          var _this2 = {};
          _this2.add = function(key) {
            if (_this2.contains(key)) {
              throw "dup key:" + key;
            }
            _map[key] = _size;
            _size += 1;
          };
          _this2.size = function() {
            return _size;
          };
          _this2.indexOf = function(key) {
            return _map[key];
          };
          _this2.contains = function(key) {
            return typeof _map[key] != "undefined";
          };
          return _this2;
        };
        return _this;
      };
      var createDataURL = function(width, height, getPixel) {
        var gif = gifImage(width, height);
        for (var y = 0; y < height; y += 1) {
          for (var x = 0; x < width; x += 1) {
            gif.setPixel(x, y, getPixel(x, y));
          }
        }
        var b = byteArrayOutputStream();
        gif.write(b);
        var base64 = base64EncodeOutputStream();
        var bytes = b.toByteArray();
        for (var i = 0; i < bytes.length; i += 1) {
          base64.writeByte(bytes[i]);
        }
        base64.flush();
        return "data:image/gif;base64," + base64;
      };
      return qrcode2;
    })();
    !(function() {
      qrcode.stringToBytesFuncs["UTF-8"] = function(s) {
        function toUTF8Array(str) {
          var utf8 = [];
          for (var i = 0; i < str.length; i++) {
            var charcode = str.charCodeAt(i);
            if (charcode < 128) utf8.push(charcode);
            else if (charcode < 2048) {
              utf8.push(
                192 | charcode >> 6,
                128 | charcode & 63
              );
            } else if (charcode < 55296 || charcode >= 57344) {
              utf8.push(
                224 | charcode >> 12,
                128 | charcode >> 6 & 63,
                128 | charcode & 63
              );
            } else {
              i++;
              charcode = 65536 + ((charcode & 1023) << 10 | str.charCodeAt(i) & 1023);
              utf8.push(
                240 | charcode >> 18,
                128 | charcode >> 12 & 63,
                128 | charcode >> 6 & 63,
                128 | charcode & 63
              );
            }
          }
          return utf8;
        }
        return toUTF8Array(s);
      };
    })();
    (function(factory) {
      if (typeof define === "function" && define.amd) {
        define([], factory);
      } else if (typeof exports === "object") {
        module2.exports = factory();
      }
    })(function() {
      return qrcode;
    });
  }
});

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(client_exports);
var import_react25 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives17 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/history.mjs
function conversations(ids, workspace, spaces, sessions) {
  const space = spaces.items.find((w) => w.workspaceId === workspace);
  if (!space) return [];
  const attached = new Set(space.sessionIds);
  const archived = new Set(spaces.archivedSessionIds);
  const pins = new Map(spaces.pinnedSessionIds.map((id2, index) => [id2, index]));
  const rows = [];
  for (const id2 of ids) {
    const item = sessions.byId[id2];
    if (!attached.has(id2) || !item || item.blank || item.parentId || item.cwd !== space.path)
      continue;
    const time = item.updatedAt;
    rows.push({
      id: id2,
      time,
      running: item.running,
      archived: archived.has(id2),
      pin: pins.get(id2),
      title: item.title?.trim() || "\u5BF9\u8BDD \xB7 " + new Date(time).toLocaleString("zh-CN", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      })
    });
  }
  return rows.sort((a, b) => (a.pin ?? Infinity) - (b.pin ?? Infinity) || b.time - a.time);
}
function dayLabel(row, today = /* @__PURE__ */ new Date()) {
  if (row.pin != null && !row.archived) return "\u7F6E\u9876";
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (row.time >= start.getTime()) return "\u4ECA\u5929";
  start.setDate(start.getDate() - 1);
  return row.time >= start.getTime() ? "\u6628\u5929" : "\u66F4\u65E9";
}
async function waitForSession(sessions, id2, timeout = 5e3) {
  const ready = () => !!sessions.list.getSnapshot().byId[id2];
  if (ready()) return;
  await sessions.refresh();
  if (ready()) return;
  await new Promise((resolve, reject) => {
    const stop = sessions.list.subscribe(check);
    const timer = setTimeout(() => {
      stop();
      reject(Error("\u6682\u65F6\u65E0\u6CD5\u6253\u5F00\u8FD9\u6BB5\u5BF9\u8BDD\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5"));
    }, timeout);
    function check() {
      if (!ready()) return;
      clearTimeout(timer);
      stop();
      resolve();
    }
    check();
  });
}

// src/space-picker.jsx
var import_react2 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/entry.jsx
var import_react = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// src/assets/wattter-agent.png
var wattter_agent_default = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAAAXNSR0IArs4c6QAAOdlJREFUeAHtfQmUXlWV7rl/VSWBEAgQQCASCBkYBMEBpRlUmnZaisJSUIZEcH6i/Z4+tZe2Srfdy/Y14kQ7tBAh4BRkWooudanYg4qoCDJlBgSVMZCBJDX8933ft/c+9/xVlVQqE8Guk/z37LOHb++zz7nnjv9fKY2VsQyMZWAsA2MZGMvAWAbGMjCWgbEMjGVgLANjGRjLwFgGxjIwloH/ERmo/kf0Mi3oSgf07ZompN1Te/3kVHftlur2Tqk7jUvtVp1S1U6tem3qSytT1b0itXoeT+PTE+mO03v/0vPzlzcBDl+wR1rfOyu10hGp7j8sVa2ZGMT9Up32Sqk9OVXVBAx4d4IC6AQ+CjdtVDU21TqwV9V1eji1qvthvzS123dD95ZUtxamRWc+Qou/lPL0nwCzr5+U6jXPTlX/i1NdnYjBO6yu630xxhjhKBhXDjAGusJY2zZkYmDc2a6x9YlBRkUIfqjTz1nyZ5C3QnRjqrr+I3Wt+H26412rwX/alqfnBJh96aRUjX8RxvSUKtUn1VV9cGqNwyBhkOsBDAZrDjULhtt7CUoc2JALkauYmk0CV6YmJpL03QgscrtQ4VP3tqtULalS6/vtqro2dXX/4ul4yGCPnj7l0PnPSgNdZ2McTsUIzNIeGgOufdu6osHDEGuHBquZAGiUg9rRcw62j7EGegO6TcaqSitED+ZbH1Dr32G1WACMBWnRWcs6oHfgRtOdHTjINHv+SUjsO/F5BZb2iViOEW3bdk8fN453jFvTFTC5qudesu16rEdVYMCZ5HYYfZAOVnMx6Ia4C/OrbwUUF6SB9pfTkrm3jMrFU6CcU/MU+B7Z5YzLXoql9X3I+t8gwch4H8jYhcuBBRTHR0MyiB9eYMbOavwKFaFlQVYGUTJJFyWaGn+MPf0KmEG0wNCqsDa1uq7HPL0oLTr75sJ6hyKjKztUUGnm/BcgoA8jl6/C8Rb55R7fLN4ampxw60LDg2bRK+NTuZwAhYKQzSYwVHOq0Eyqg/SFxWH3YgbS5XSgIbzhCMGJMLC2bteXpf7WJ9Pys+4Nkx2lHtyzpzauQ6/YNw1UH8bh/C04no5PiQNfcRHPJSddHN/7stSIUl+DkY00LM3ADbIzQVYeLEW7RKaet1mhaYcFcu3gYAA8buCqs+7nFcQn0uJlX0jpAs1okz+127JHT20ksy6fi739H7DUT0v1+tiJFFMEqaHJDSfsuq4j9qxiIwosG1QOEOmatYrxQ60DZKMN2rsthltohCblvnS+QAy1qctDQxc02j+pW+n96a5zfkvxU10U+1MaxIwrp6ZW+0Ik5wzbc/zkDkExuCbNDV3Gq70OSfaxdVFYRdPapgsegA2bfFAcJACI5wNImmUQkjGxNXs2QTUNlwMLvA7bwG31VLjf9EQa6LsgLbn3c1gNeIPiKSsM/akrM+e9qmqN+1xddR3ES6khSUNkZW4pZ1YtsdxaosVgwplkTzQ7pT0eQrE0wJ2LM5EsAXY8z74KjMAmXmcx/8YzFNKaZK6Y8cgHpsXtSryfUPdfi9a706K5D7jJdq+ayLen6+d+uSetmoBjfdeH4LYHN28sNxokH8MiMhs2Y3QOIfdaM83JFeEtzSjSsC3w2NU8IOI32KEYFxuUOEIzgAQoi/wUDLZZYFiQxvDQJG+NQ/j9CzFD35IWzfkv8bbzxiPdjl5nfX0KTu6+jD3/tLrGs5ac6RiEzglg3CZrQZWBc4dlu+NskV0q9mRbDaTlbEMyTtH/AA5HLhqiV5hwlHmqyn3czEHj3GTI6QmEkgM7w7e6KkzG1XVqvzMtnHtlCbs9aKxD27HM/MqhuDa+FrdtT6rqXh8BZsXSxkiMgsh5bEsxMtaoNoGThw8HuRnoRkyqY2l2XdNw4MCnrkchO1MatBWANOV4OMUOH6YFlkrnRJXj8XjQ9Jq052v60qPXbdeVYPtNgBmXHlt1jccxr+vQlPqKdHtWUDFBEhQTwjjMJv5bpeXbxogWUTj4RsdhoZA0e1xhYiS3+HhFG+MbVdIdSkBsJgqjpqbXMuq0JNqQToeeVqq6VVU9f512P2V8euyon6Z04xB1Ymztsn0mwKx5J6dq3NW4S4bHsnqq5nsquuM5KzvGAbTkduagSLEPtiWZW5MVVoWpVgWpdjDdpfEMqYzCaN7vt5WFetDKOM3wd1o5kirqe7tQMo7hdYpxS7k17oS0x6TdMQl+uD0mwbafADPmvQy3RvGQJO2RUufJnlLIHPksYGJIF8OU00aZD4Fdx6Nhy70LIJWtZTfbiVCWh0MN20Ld7a1ChHLcgGafmgmdmNmGkcpQxhnc5LQhZS0JCxK3DjkJXoBJsFt67LofZONtRGzbCTB73knozAL0dff88Kac8sqF7e0dOfD0RJpsUpQalnhCNZNo+AxlHTNplNSG7wJDQndjle3lYUpe0A1QDKUbZoEjZHZjmVnlJMh2wOMZZTXuhWlPPO1+9LobC9FWJ7fdBJg5D/fze65Bb/bEc/qm9+x0zoCz1Waybe9nkxcHln72GRTPqkkWSJJgBM2c1uJoK2bGNdaQLUefiq6X66wowQZamQ37AqNgO3CD3yFjo8Rn9Own+06STxi7Xpx2f/Wq9Nj1v6D2tihlBFsPf/pXZ6ae7h/h9uc0LfvF5ViHE/RWAVDukbDvLLyE4mhr2E1p6GUVVVC4LOtqUtkjlE8k8il3/waJLfU2WGziSbfUyTGabSA0d6/MgnzjlQjguoHkFA1uK1I6LCaBzSw8Am2fgZtFvGm01Qvfd9q6ZfqC3VJ315W6px/H/OjtEE/MhA2WUVTwSSEJ21ZsQkQLWkpgMYEgkg74kXrLc4OvXWvI4BPDR0PwsZI0vkhRg/jlZAo/pbl8ZkFgYFI5TxXAzCt9lb6pj3gbe4p7qlb3JWn25UcG2tast/IEuKCVetZfjMu9Y3CzB8EP7twGQmdC0GnT9t6r0diTG3nRHl8kLvg21PRR2pH2NuJpJKFXImdNCjuK9moY2zW8eRQyRwv/7eTQhpU68tPRf06CGG5KLVrpyVNDNY4VG/O4B65G5qUDvzq5kW0dautOgJkHno/r/LPr9nqbxsVUHjZc5o7JUwbZWUucdVtbJTJSwyRbohu0xoq2oRlIMRCmL2nGcF20bVjQJktVJhpHoLKe+2l8+15LMy8x1NFmbfrWL/E1edDOdkEU1tCp27x07nluGtd1YYm3NejwuOVYB8/7q9Q97oeIdiKHlZO/6Abwrfuq6JVN1BGASz0OWBbqzoSyDXHcPTa+IxRYxBY8eCUuNTUnRWRUJ+CTQaPIRooWX2DIDJsmtkFAbt/htLOB/mLCyY3ZZgQ4MZpZ0y6hNvts8SAwvRzTNzctetN8BboVNgpli3H4lm6760Z8oeI5caMnMCOpbLMjTYe9x6FY1NKJvYN8RcnFyqaUcLCxRFIcSXXVAssmCwAax5IyrsAhwxZkM7QBKOKjYpSMYwyFRjJPHlNoJonruaJB0YPlw/oUg+yOAjQ3KecEbVW4oHoQO9lxacmblhrylm23ziGg3f0RvMDzHD7SHRwOGfGJTrNmviwN3FqPG2oQilCbwac0Bl90bKDnO67qoJm+GBCqsgiStbkGpaispnLmg2XcITVViMPIrKZZIJuR5gUUQy6QciN1l0YIQCnda3JywvJyutW9T2q1PlVGXsKNlt7y+wAzLj8WD3jwmlM/X4sd3n9mZ8K6iCZNLGXRaUuhNCmMD5GdLlcVsYlG1eG9F9zQcGU4pp0mAUX+KScLWVY4zB4bbYJNI/svTmlLPouqxsB8uoT+WVjFJ9qszZMp2bYN++5D0p6/XYabRLeazuZvt2wFOHzBOOxan8Q9/gmYnkUXi4Asau2BTnpGvG/DWFGPJxEdAw1m2JtJw+AeIl4odLh3nJxpa0sVm+GiJlYJRToGP0vAFL9QJFnaFqIckSac45fy3Cf3VcywbGs69IFJkKp/SgfP3zsLN5PYsgnQt24u7vOfMNzS32SHqbM9JycHRNOZwZGHxPnMmAYPNUUcMX7I5q7rclAQc1sUNvERIjcu9unSKEoBTdVQCp+oORHtQ3v2xNxz2ci4RGKDHyro08g7JpnrWYVIQEjO2hABYFCxFaPc4FBQt8Y/M3VX7y3Zm0Mz1M0r9mLHrxHzNLvP71BRMXG5Q2Syy57ADXg0U7eCOiBgZdOnSSJxUCjcWDF3Ggv6tTuFoMB3BLLVJkzwYtVhFPRQLmySeSDSVwgWRwcu7CK8Jm65o6vsS41o6VtG1IHnCMYUzIK87A+E0lI9jvcpX5Dunrsoq46S2PwVoO59h+724e6GEsPgLBc+cIzEGeiRDX3ZeZdRK9RAq/M5ASYgj5S1iOQGBSUp7WQLOUBDL09EyCjO1t6WCfhWoB0KwUJNFvX0CbkMsVFdKLtewzcF4go77GXCRkRKw0KYSRCig0GfTGr3ZDw8/IBgNnMTiKMzn3X5/gj0NwhqH0ZSGhNQx++CaQNgriQvOkxZBEEg3i3LgBpE66uUsgB6MMpNGZLhHAF6Ugs8sqUheQRoehGHoKQHPm2hKzsZGr7aQwNwdAeXkvtwmp5sfIFjUN4RNIiX1eFXcm7ADyySYElkuuSsAeP5afGcu8J+NPXmrgBvrbp6OgdfHeAChlIk3brAHkQ/jCY/htpoMoJDZdMD1UmLgY0ceUOqYJQ2oVLAhImxfIJ4FNEirpLPWKgYRg0BCgLyUVm3SbDNTRQT2iEF6JAFnnyFrpzR3BwRwVixY0RAFOBTuqBm1TMRvHeF19HWHXCbZHzI5XviGc8tuBZ9pj3mZUdpyY11wgLNKQ2uaxi/GWq3gymT4AhoCLREjcx0hunmSjAlzF4RSiiLhQ1rK5Hy8OhGNAepQXCWVTYgXN0iyII0SEJRufASrRDZ4LqKXGtDNRTzFP7kJ+MZgsmoG3b4wklKOBcYODrdfe49lIymjH4FaKcz8JIHBt8yrfjCI2PyuGIwI0zyM+36siWMC2LOS6xM2YTo8BHKUCr5hIh2cy3uwBDY0muu5CeUZcWG6dpEQlsTkLVJOG2l4ZAyA01LfYLvguBzJilV3k/BwkYzTH1kwzDkyf2RE6uHKRAxojRnem8EQHjDGucCPW+Uwig3o5sAfJ8/pfOw52c3DMUDcV7ORNYpCZsYpmP9J11+Cm2MGrtNqXWfW6OoJRRtyG1WD2dJt9GmhRXypFMI5Qn+wpZtE2OLUSNfHGsKiDyNK4iwE4NSCMorCLHIJhEl+3e/MelcHvmRWochFOgTArJrfnm2bp+Fp4X4+ZvRldFNgDU7H4c0HK37/REQk+OB2Oy2xFnwFow6oA2DBY8b2QcI9VzBTKztuGRRk2niXqEPmVHcgVfGRUN7M/Vp7B+Lzr1lPgcLOgIwc04nsljMLwkqqOXxUxolwAymsQ45a+hYAgpm6TTkLpaokIPd2fI27gtUra7D0rielxTAm0SObgK06zNx6bEBGyTGM+ZV7myzBHLxtYWedWcp24O6CRHPyG0ALPecdMpGHhRD0wA7L/CpK0TxnRvuhCMpBMEMS7czR4XU9MJKdmL59MowIHJSMnOQH/JN1uCBhUa0YzJF24RsFXZ4UITXyM4Cc1SlwRzJ7Iiv7V6tH7gNJ0FT7eTPDYCgUMr+UeTIqiDLYr4e2N8cQjrdulEX5hifUnDAZMg9n2Tsv8GGUCaD+AWoI2IcTDc0BethBh2+iEm9Ys7l+DWHYNC5vJPhTvMkI8O95z5nJVOOyUEb9Rl16dQhyyryID33YKha7x6u+3qPSMvf+mBpszEaX1zfxLJ24Hj8WgcGv3jip2jgnv3kx8lAZF8sOJf3tdNuu3WnI2ftibfG8EVpl9dtnxCtFn5PYSDd88d16YEH1uAKBz+5IjAOhq0ceW/OTojNfYQBDF+EgVgVIhsdqh54mJpDHdbYPRZn5UbT9pgocV2ubMZ1Bt6En7hLdzri4F1TD74KSDDc9JMS8Vst/E4hiKX3rUr33bcGL4BxgaUHCKkQk8R9uMQ0OsTIUNW9V+qqToTqVVTflLLpE6CVXt3skQ7tmbCg0HUGxNDIcBlYRmKvnz5tl3TtF/86HTl7Nyqja2YpNHbUM/7Qo+vS+Rf8Mn37hntTGhcJAQ7AMp6HEBX5LO7WCDDVFnawyslkw2WodM8YODodSGrFhrLwVVImN8vwxLfiDpi6U7rq8yel5x+xJ1TcOmYrgOx/XT28ord9znv/M/3gxvtSGs9z7Qhea5H3vfFMf+XcYFs2HKdRTABmd+QydcFOcHeizjaL7tvZlZlH16NLAZr5ve102sunY/B3x0sNPIhAQqFq13LePlN2qj770RemvfbCj4QMFIcLyDuX3vBiicm+gujApi/892tEqWQ5WzYdw5TIxiWlXhmBbeiU8hAS0goIrGYf/z/PScccOYWzToaMP/8jTTaC2muPCa3/deZMmLIv+HjFWvcexMjIuRWHNEnwi2mYxCekGVfuapojbzdtAkxcdzj2jOl46APE3MMchEVLPqe2dXSIa7zMct8DK8UOBLOglSXCDgl42Nlu1/vtvVN19qkHp4SJw8J8DC486nHVoCwwmVH7DkHmdJrZMmVfUuK5CD+cZDYSVjuaFgS3Jhr9xMcGpWBIj1IUKuNwd8ghk9NpL50GaE13ZM9iKiex+u78ZQ+sQec9blXhzXBNEv0NHrnulx7q1gF4QLTJbxBv2gRI1XE4ION7/L77sJMozJmVCM36nrMUcVGpp6v63s/+lO5Y/Hjdwtcg3dDNvQn4BrJObz9jdtplMpZDJCX4pWHwog4ljWWnAwuWk2l9f9pl56500AET06Ezd0vTsERPGA/UdXj9HoOmHvhksMFpgLIfOOIBTLGQmQWZ0AR755mHwBd/EYQY1LfoVReqTMfjK3vrL3x9Ic4B7B0d02yUrE0U54nBTUjoA8IWTiIqjNcmlk07B6jTiwbv/cPhe0oURxMYA0aQONdZ/djadPGVC9MX/wFfGoqOlEBQjamBfaaePX236tSXHVhfsWBJShP85SX21zJqljQo7CwG+mTxmgOLyfU3J+6fzjl1RnrhUVMSDjM6Ee3tHUgPPPRk+q9fP5TmXbU4/eo3OIHuRlriale+5LREtLRntvlRkxv4O+DAXdJZr8aimYOlwEtBioOlbP51S+rFC59IaSf8jhDkDaLZRG61wsK7zl4Cxyej2WgSHxuuRqoDYsN6R86fmNYl/ApmmpE7w6QgyhgsGtO5hcWW8u0LhrugDWLbdZee9KurX5lmH7RrxUGWshkHiFjccKX41W2P1iecfkPCOIExTLiMAyIDIpEp42KPnz59crroQ89Przn5APCoDh3sSuFWgWOzvnegvuSbd6W///Rt2COxIuCnCTdUOnwanpCFvXYgXfD+56SPvfvoqj2A5SuUh4FDH+Xread9Jy1dtgorJRdlKErXcqweYaPBR3+ji5oELuTazKObJ2lJmlAflW6bs2ZD8Qd/5EPAk61pcDTVVgA30+DTvQUTAVEafbRgvB2phreVj65NX/rWYgioqegbI4cPNk4F6ucfMSWdfPy+OBfgDFAWsg+pOwSzwog6Cpb85x09Jf14/ks5+Dj5bOO8rF23B+yojEMzji4850Abm3E9eKw251nVdy45Oe29B1aBvg3/mlunJ/QluoMwp+y7UzrvdbMYL9T4H7Ot8+gptoVbVVdctzQtXYS9X8t/ZNBq+gmOZhIYISG6AXFr84zjhAvsqWlt0mynxsbKyBOglWbXqZs/sS53g8G4/9m/RhIBR6gdgz2+K82/enFa/odVOBfwZR3IWgxoSC8NgBaa88/BOSjuG+R8lgrsumVCYosCIP0Dadq0Semqi09OB07dpRoYwKgHdPgx5WxCBWDVxz937+rSTx6fxo/DJNCKWioGzV6XBS0yMFHPPGV6eua+EyvMKeO5iP5zAY97/xM49n/+yrt98E3Kk1tC2YdbTwlIYgSO9iFJqZCnP84DMV5dXLFHLiNPgCp+lBluw3PuOiKyKOGpxVeDpMHZyGKhR+0tdPqxB9ekL39LbzEZE1ud0Qd+1MDggJz8V/umY47Gz/3zJE7DWCjIk23sOt5luNb8xPuOSgfur4FoDCIotwO8qFDQqoCRe9VJ06o34yROJ4folsyaDWyilw7ECuFNnDwuveMNsOO1bhbRMCZMw2Wnv/6dpWnx3Y9p6deAenzUio8yCL6hsI69HbTrZ1ckauxYA9XsDt4GGiNPgLqeqbmVPVlH1A041+WQDzyHX3w4U1yUMx45DwkauNHxVZxw3f+n1bwiaMZ0mM5wQHp6WtX5cw4DkKNFLdzYcCUAzQ/2wuNfuF963SumYxy4GzJR9ANSOtjQFz6aeJJTK2IlUaf3n3do2mMfLH64mycQKmiO09g4CtmxeIVx6kunpUMP3g3nN35IzoZu4sfGFm44rVrdW38OJ8U64YS/UCUVk0H4MnUqfAUcOhE62ciQpkNlxLIJEyBNzV31SRA3JopYlBZ6i2DUz+hRKSCN5fyhP65J/74A5wIcggByfR4vczoow8i95uRnplmz8TsT/Jociypu4uNMJLLCX4D54FuehW+o4+aDi1nHYFOzLFRRkQ4p3aauD5w6qXrbG/GTRuv9/IPyUPRag0UAfHpweXn+2c2Opz7khAhWVgoZ4/b17y5Pd9/5KAxxqEESTBU1aO7jxjFwctQXuULLx4KOmWv1jaoE0afaGucA+Fs7VcVXvxS4BShSGw+I/UQM0OE08GCoa1amP9gWX3RMl+Dy7s8Pr9UqIGUq0V5VY8ETtUkTe6q3nYGlVRPA/Ag5J869Ye8/8dj908txyRd7f2A2PoBdBJc9BcGOWefqd599SNpnf3zd0f16nz1CGqDnZK7vSy990dR0zLP31kkl8fXauu/xipUbmHDVW/1kX/3Z+Tj2d/E8yPxhm0sOhZwQ+MRolMw/J4pUZISNgqzxnQF8W3uEsnGF6St2ARh+28fOhCIOYnICNm6HnOOaW4uPfaaFjIxGE9fZf/rD6nTpt3GNT7QsQJNJo7NwqLquz37t9LTv1J0xGDwXgDyMZE4bwCCfH3jr4biUx94vFWxFuPogmrOXpRlYNQWNK4O03z47V+86B6tAL64IwtZV3JLW+HJUnf52zqHcE7HqQBL9YU3FaIuuqm9i77/rTjv2G5wphJrxzCzmEHPOwkok/RCPG9Fea7zwm0yHH4ZkbbxsfAK0JuJPs9S72EA3oTUU/cIpGFqCPC6PSp5LXdHqBSl8cM37pW8sTA8/ti6vAhqQ0ogdRJuH8n32nFDNOQ33y+OOXdFxqnEvfMlx+6eXncDXFe3Yr8lEWVmkDAZwY+Zll5K5glX1286YlaZOw+11nAvomFImmzQekB57zH7pxS/YF/nAyxnsI20DNGqw8PQPe39//ZnL8RIvVgLtSRaIR4gMwNYmpm2zOQRGZw5sTN+N1eYJKPiT0rp1WzgBumqsfWknRlSOm8ICj8ch8ZUozlMdA4aGCSWpKHyqebhYBe6/Z1Wa9207F1AeNN2hTR18tLaYMY3qt79hdpq8F55Nxf17MinHpoVn6v/3zYdjVfWzUlqwCKsA8WhMOGhLnzIwPlcBPpx6z1xbBWxI5BAKgdlOfzv3MJ1zxLwTBAML1XCDlC343rJ0x+089vtlMOPzQt9luIUIGn5XOft1IxlYN02kHkzA2fMWToA6TUA4WNyUXw2vueSAFqGRVGf5MEKS3G0SLKFtyxlamjkQYBXAPfD06ApfBSCyvJmljqMEQJNXBAfhmv51rzwIS7IjU5lCnKi9+LhnpJcej1cWqOjs5oSyOWBZiglqJftzyGZSZ4X6za+flQ6eiaMhVx/XkxTtZ+NR76tejHtl6LyvhG7IfoLkhxWA164bqD/HY3+x9pqNKcp32BR+gowpYIiWRvaH/zR55Et0D+5y4RJm46UIYzhF/tGGGqeoViIItuRHDFGhgfjx61bMEHLBkTQ9Gw/y2VYnAwSrwH3LV6XLr12aJUyIdcg9yojWbNfpXWcflnbaDaG1cXZuo4dnIF3p/W890vZ+qskxKoRhMZCWOTZDS+fAQe721OTBZI/J46v34rKweZvJwSA8/+zD004Tuu3Gj6ApQyGGk2rCydU/uCfd+nvs/bzJVAqpnn06kduEEli5P9DCPyWUeEx0K3XhG9sjlI1PgHqgCCGQjOX94g6vf5YO28u4I1hsnAMmoXWRi84W7rlffMVdacXj6+2+gCv70LFlBQD0d9Qhk6tXvAgXJ7w8Y9bW96aTsPf/zfH761EyHcltjh5xgA7//H1mHIvxsZqHDDroOJWlcraHU5RzXjsjHfYs3JDiLWI6wJXBwTN2Ta9/5TRay6U5yYYZgxNs7br++qJ5dxowXZpbizVHB/EGS5EReGO2o0/sH71aWwdnHBNbPBnYaBlhAuAXnXlR3VHMhcVvHSUHobGS0Lg0QpBqQIpaJNOE/6TVphpWgeVLn0h4Ikaup4WCohAZBlzdWd4z54jUxTdncC7A28TvPfcwvFbXnIE3IIU/2HPw8fpV/Z6P31S/cu736n/8/O/qFU/04od64ZhZjFKQjJfDO2mXnur9b8al6AAmAC83evvS23HXb7ddxmnvL00sEwGmXlXX/PDedMutD2Hv92N/IzbKphCdZYlPK7TJcz4qTgW1sJE6awSgGNR5nAkOMNCNl41PgKpah/VPIB2dg+twbm7DCcPCRGiyD0FEFTqszV4YAYwl/OKvLdRzcV4nW0+ILi0zdhJJqU885hnpFSdNTenR1ek1uOP3shOfqb2/nD45efQBW+7xS+5dVZ981g3p81+6LX3/xgfTxz7x6/S683+a1jw5gFerI5jCJz07m37f8OoZ6cQTp6X0yMo069A90nmv51s8MWLoV8QbUDRHPtatH6gv+ir2/hZv+hA0ChvuTyRp+zBLlkqXm4kaDcd0ZQMy82v8JeT13evDy4bqDUxFV5986s64VHkbEjNBQQ8aWMQb+VaXFD90+E+9DGl4d7b1SiaWC+Li8uixh9amqftP0itUMXiGZXABSzhOkhOet086aMbk9IG3H8m9065+BMtMwJK4HjNpnqG/6e9+mW6+GXvhRKwevAmDdw6XL35c5xQvev4z+Bs82UZhK6kcCGCB5m3pk174jDRl73Hp79/9PJ2UNmf+0XdYQldFXWtVC75/b/o3TgA8DMt9CgXUCtssZKrQo+0hEZK7l+oyGa6XURhsVePrYl2fTY9e/WQWD0OUfoeK+YeY+9f+HuneD8LoEiiLqDTGbLUFlEx+Gu1SzYWoUKwjhHNlXE/PxDH15m+/Mu02CSexHIysBAMhkQcC/zFnuEW7DV1oSi5oNNhsGDzmf/O7y+o3nn+jv3TpPqmOg9zuu45LP1/winTIwXhPgbceowTVQDV+4YOPlkO1cGcsSLiqrMeVwnFnfC/99nc8+cOkcyzGZ3ESIjMzXEnAC9GkBRLKpi+EwtxssNSlemG9fupR6Z6XrCtxBtMbPwSktBrHxRV8U9bD42gBw1qkWKwTIMQOTZsPlEqF26I0tmTSBh88j1+8cEX6xnfvYdsOcgEHjhUwyAMAB72NEcA86Rh86uXBhx7TsXJ1X/2P/3abYD0mg+MWg7Ti4SfTxz7H917QY+irsK8ko2l9Mb/+XgH18rIvo2IDHGBV1/7wPgw+/ug4VhtBRecdj8H7+BbGJWkxMS6d3kHfQ7J9kaqByZrxV9WDIw0+zTY+Ae44nVfbf2IGAl/ZCO8ehsJR0kLAAOx9dwSC/gWfwdGtVSIzsBNYlj992Z1p5Sqcf2Jg8uoQEKGf206ArySGnE5IU4zMfR5XGXfdgVuvOgELYyqRhuKE7nT1DcvTDT/9A9VNgVXgoW7SbmbyRzJ2SOjkeKkPcx77L7z0dmhRkQPImv9JNIXtYi1pBOZfFkBHjenWadp0UwA0wKvt7fa9DciGqY1PANpV6T4LlsDslUUkSIXjYYnBDeQ5EOpGtKWhKYeUGuYDFFaBRQsfT1/7znINhPiFywxnEILPA0Fh6QZNO/FbWV906R2+/NLbMAXsAVzWffhTt6TVa/r45zvUlexvGLMmL44HHe2lvnJwIvG6/7e3PAzfnZfkFjMRGmBRg2dBIVa+sLEulpYWal4GLV/Lh+nlENbIEyC1FnLmMo5ySyS7L26YTTgesQUBoRMxMEUHZTNIXTxc1vFu2Sos2zzZY4lBZq1/JU7HLuGAsDGqSlz6eYLJr1+J5xvt6KQ52Cw4Qbv11ofx4iru01MIdvgFkUvmsU9u2gg5DPgHc173X8iJh5OVUk/AMDAcXyDly1EKXxmXBPiNiNYwYpgRv5QZkLTQiZHLyBOgbt+OP+smyAg4omiCYSBwxkDyp3QeC5/xGjujuOVBJoeO+wJ34y0ZPi9X7wRPKZqA0r/otBkTAAiGFxXv9PzkF3+qv8n7C1jiGZt2zrARom8CD5Pgwq/ckRbfs5KTL7ilZjEKdGpxSUG4aPM/yjdvWJZ+9ztccfBFT8pyeE40LMmYAxb2IzQ0z7kpJjwzFZrWbxjlMHCWUPf3YtJh5o1cRp4AVboLp7p4XdW9Mha6z0F5KDkRjKT8RBCmx1aOlQ2xidjBxV5TpYvm3a5zAa0CjTmt3M7IIVtAcQnn8ffDn74l9fFVMuCZh0huJHFQPFglHsVq8dHP8jcY7eRL+BEe4tC0iP4HvwiCvvm8/8JLMAZdXPqHUSr0Iwcli6trjDm7bt23bcesNJaZUoATdgR4f+oat7zE2xA98gTYZe39GJyl+LNmFoacsEN05nVEOqSjiI4BKllmUqpIRAhnsq1CHm4MLbr78XTF9cvQKLosfbLwoUHUIkPIRlV9FS+f/vKmP/tlHwccBoBSF0CHtvxKZKsLV4urvrssfe9nD0DX3yuQkvkTKRBHCCDWFML3ldcvTXeWz/spG6TOdtEzKJi5CGxsioZj1E7mE00ZNOsBFfQXy1Pr9+mO01cHzsbqkSfAb97eh0huwu8CKKS85zN4RuRBlecD1lMoaFVwhRyFDItW0SaJj+xZY+n8zOV3phUr7RmBjAgXkNQhHbUUeMhtpT8+9GT9z1/ALYxuXncL1KTQD/Oo2adGBVyo4yXi9KFP/bY5ISx8NGuH+89A5nvFE+tx7MdNHxzKcil0jBcrEluNkG4sWtuyFZQR1HV93/FUiWXWuDvx30TdlFJEuFH1n7DTCAVuWKPAqyiPDi2jPDahKR6mVgRYphLxR9fEhVq0ZcsNVoEleF/+smvwpFDrbkA0y6Mg6dOhnaj++Yu3pQfuw07A428uWSl6YWZgM4ncs3L4GLxbcfzmo2q4NkPqSQPZkIH7bWDpvroUL7wuXbQCE8DP/HWymJFzNIKiXxiFVDXxhImNY3tV2MJKqS0lGIM2nlTV1Y2N4sapMjsb1hyofl7XfSsQHPSbYEvXNM4J1KNgcqiB3uteAO4LsK8sYndaN62GkjZXgcvuTo/orSFc3zLxnCxUc8R8+gEWT9x+eevD9bxv4W1bfZ0sFM1tJDTCIIRNPAtNrSDH9dT/+u93pKX32gmh2djgx5wgTwU2PGd88JEn7V2/YR73hiprZpFu+GGEEaVNNbZC1tBU5lySUZZTMwp+T6GuF+EhFZa+TSubNgGWnM2D4c12GGiAbS9ARAzM2MxOxEcSMpeEWXQg65EROo2teGRjT7xv2ePpU5fpqgYpDl0HRDM4HADcdq0/+MnfpHVr8KhYl5CGTx2hy95bTlPDZlTw2cYHTw4feXB1+rt//TUZ+bW1HAN1WABgUFX6l6/cnu5fjm/5cPknU/85xUJZ6haLZ4pxlVkwUGzdJMvQVqy+Va6VZNflCWBd/zDdc+5Gb/9mfBAbfxhUau512kT8TPmreEnYUdBJ9tMCkyR6qj7njpOrxwUhjv5JYJMFKiYNNLRIIpk3/+bP6eADJ6UjD9mT+edvDLgyPeDtB+z6fbhaffc/3JSuueGefNkHLZTwSU0Cmk1EHdJGDRx2irrwfefdT+A1lyq9BA+BcE6I052Ij9iYZ3wOjXLJVXfXF1x0a2rzvINFGIaurZHMg0KKpimL5TbGkbx0lenSsmDi9h98fjA9eu19gTlSvekTYI/X/hlu56JPO5fu5YAdjThCaDUlpOyjhAxWdFMq4hPSHDgtUfBbC+m7+Hr5ylXr08EHTEp77D4eKbfE9+OE7Re42/aOj/wyLcAdRHviBiP5M+fcEirwHdY5JuEWoNhGcRo71n/8/IF059KVaQZeDt1nCr555YNOddwzSB//4h3poxj8fr6ryBs/9BZQUNI/tSMC1mTYsVwibPyRmktcJSopoZFLYIGhXKQ78KWYC9Lj14/4HkBADIEMwbD17CvnYxU4B3/2Xc8/CvdSJ5it+A6LqnDAcx0WHSZscEgaWzsV5QLFJsALAL2bta437b73xPTcI/ZJz5jSjcNdOy1avjL9fvHKNLAW/dbjViZSnugPpWk0LsIBxJlJ2iaKrKSCje+xfA9x/MTudPThU+qD9t+p6ururh/485PVb25/OK18DI/e9dMuNMLHBz0Oapwo0TeD1ZZubNKpn9o0OaGM6VKdzdEyW9MWAPKOe+jtvg+lRXM+Ac4ml4yxSRaHfu1EHAl/jL9ihZUDQUTQyjYQ1EtHcmRWLs5Ro0voV+EaEhO6rRodHFcgD3YE5MuZWPHU5hdHccWgeMIMLO7Ng5dregjPQ2S0wT9OSeoYFLbRPxqTyS+JyDf2dJ7b6nhPIYtblv0zgSQigRcTw5gWUfhUi24FhxYJnf0hLvElcVTKsBLi52Lr3tZRaflZ9zaCkSmuVZte7ur5b/xO0C9xMqgYLUKYozVMfy3YiLWoRRZtBsCO8V6CgIVHSi2KjaQTsnhyx6d6vL3LM33Q2X9hEgNHVnw8rZZTMAPSXJBBCiVqEgJ3BiteWso3asahk02T2/4qhAYi4Bwiuh5azraYclJNqnilwE0xcUKMGqsyc3fdaAefEKObAOn0Abw88YXopOLi3oEdWkNX9oxseoiRafb56C+lSrTphbEfEkwkFVcTnY0zkVUaOWQmtm2DbEhsh9x8W5t03tkzIdhiY5bGKGiRnodi6I3jEahyWjOvsM8ejOdaQHIdjyfajSWOxm3e7K6/mCFGQYxyAgC5r//aOg3cyjcxI8iIMddFAHmyMGJOAtTRCc0QgIQO7a2fmAQizEPTWZ9UGV9gNOsoapsjydgmEmvTjQWYk825JhBOxNMxeDadHYlqNIgMEAX/HIqigKMGuxL7ruIo5NJjW8ahS3hKLBLpoMXCky+K5BlExTf3U31DWjT3V1IY5Wb0E8CuMT8Lz3Ts7lgH3USgPgR7UJ2TYiOejdQ56Ja3D2ga5mUyhO+pppyyxg4pd6OQmRNbYTKiJ9NU3YA4MI5By84NwDxaB5xDNLNt4jNO024oavIjTrNBm5PI9LR3kYSizlWyHiYFeGyCwn6CJ3919Uk0N6uMfgLQzZrx30ztfvzFkPJHdCzwiML7EU0liJ1W5M7NSwg7CZ7k2A62LZGpY/uF6YcsbNgWlkbfvqlk7ooBFYZxbZaYZ3F84I3GFm36I74NDlumH3FITlX/0JZW0nRo0yn8UIkFLA2w+zUNaEdH3Fcoa2WEjHKc+fNk9Ntp8ZybTD767eZNgPtPXwv3H0Vs/EEaLxF6tKEB0rjY4j8H3NOpicBO0Jw6rAXFhmgXgnaW+NwQIxeQfE8uFygz2dlIohgy9wFlYXKS8KNitGydEyDUyGrCwwb/O/y6jcRCD9wMZnBgm443PYbmiqS0A+1y5o52knLDJAz0PoEfiP544WHU5OZNALpZNOf7cH5NqvgDuFFsL2N0jDvv4RRDi3GHssnQwuBxz7KJYYpKtjYSk6kStmyQzm3ourr0bANvdBiliIfJ5p4UYt1W9EbwLMNu7M6yLDsO8E5X5FKF+tGzHB8EGSczaWHFoKEhJbTs+b4JY49Bi2f+0LkoLToXXzTc/LL5E8BC/Puq3fe4dgV2hkErcAsoSC6G0ZFyudNyFrGHPdp5hyZkgISe1zHV6M+SNsg9QbKAIGahwVfLgIwLxcJPNoNK0EbZNLVBNXtuaUo9fgJGcaPBtvF8wjUMGMBCnXVr6ofcRZGLvINQzhPwdj/eNO3+DFpbVLZkAqS08JyF6NY/Vfi2i7rg/bBUNHExZhUfzVATn7zca2hRWBRrGkLGQUo1qaDXyaO5cTIMsMNf5hX4RkKnFCoes+KwNSJDHxwNMWx4qRv61OInrKOmNgpE5sGaHVsPxqdMA0ElnYjUeEej/t9pydkrO+w2o7FlE4AO249fnOren+LvCKmH1ilLkSUgEtJEF1JyNP6NKM+F0GHdYAZXrnICQ8f8GZg0XT2sBtc2NoZehKAh5BhIAiJ6YF7BB5DxDNH4zeQQNwAysHt3XII7Rxo+5llbQiz5mgRc+o2BGid+AwMX40/I/7hR3nxqyyfAkvesr9vVu+p64FEkBat6zNume0ZR2gQqXqhoFtg+HV2lZhaTRoOygKCX+EdN6uZPEOCYvg2OBUA/jkQ9Lw3pHsBg3uk3ZiW90JYnf0Q0HItC3qVL/bABgMNJN0MT3D7CL9RDHyy3pREBUXjV1V7/Wyz9F6C1VcqWTwCGwT9aWA+8z24sOmTE7D1S3zWTrV/NCSIVLaGkZObJiX7TRRSH8CQHd1DdgDuEB1NUPhYdhuQZ3yOxYMAFEQMmRLb53+qQiRnymO1Q0aot4Mar+fI2KlvZLRzj2uR1DUYGso1vaXWdtzWWfvM0mvcBwmJDNf+U+Z6v3Qu/1HCMvqWZIzciD7FPeeMiOyzsmyeMfNuzJOncSGhITVJN3/CgLny2DNvwqMPiWl6JNcyGYlqzHqoKzlBmoWnRKz5wqWsRWx3GeJRtpLAcUDkA7TkKW7Dxj0+d2m/D1dePCLu1ytZZASKaCemDWKL+E1+BtjWXWURn2L28t4C2thlZuozmViY5/Q0/qDj+Bl5gM2ex4/uCn/0Q04pTSnDDDenGavqJUtKMWOMjoUnIKdFJRz+pwclBnj37N5sGs7AEqasm3vCp+/9fWjj3SrnZiputOwH469R9/efgcLCYlypMDktc+uV27kBnopqsNenIqk5o4KkoaLRY40MLsXId2IYVskbLAfPwxRCZhi9IDaYcwYa9Ehg3hqrD0gZCDtTGf1iZ/5i0WZ6PcR4fnvPjYc+30qTejzhnq1YbCHsLfcye/zx8jwA3itIUHA5y3zaKWkZCC7Q5hJH3bEs9IRawHK3czIRMQp0DYZMnI42OYCCKiYiNO5sonbyIJXzH4W1DDrNeRgaH/nhl1e77SWq3Tt2ax/0yjq27AgTywjm/xl8XOxPdWKn1ThmxgeHyp6Sx11EyTQKfop1J6lq23Sr2LW9S3JCioq3BV4MbtqwepG42jE9UM5HMFHzsneQ2Eo5T50qjPdoAoBfadhgMf+HB1YLttXN1Wd33CzxzecO2Gnw63DYTgMiLz/1RnXrnoDv4+296YwJMpiT2w+G6j4QVu7zSlyeM6ecEo2mXYyTKwUfbZ1gci+VRuKZIXBmpdlzSsjNpIFKqe/6Q2epMjtlkExIMAvzOFbxTVypUBZuS8GRdRosEP7zcq3u5E70uLTkPXy3edqXpybbyMXP+aXhj5gr0dmecxVqflWh3yP4iCgm4UWacqQZYSEpMmw2GCbsOUygql4Mtw7c7lA14qgWOaQOZQgGTGI4sqVqOYbLMNiKA1CkYs+39aDRDKWKWE8sD3+0b6LsptfpPSwvf/MfGZttQ224FiHgXz7kGZ7BnoYnblr4SMHPsszKIobX+KxuWL22FwAU2xAHZkc9iQIUDU0Fn5U5CyAI0VG6zN4/LJBBkghhZC/FazHTdcKmDUtpAIZZ7E5b6Zil14giMx/zeH+Md9FO2x+Azpm0/Aehl0bnX4f7lacjOg807BGWmoONNVkPTRpAi1YVpwaVSLuJjY6rc4qOBczo0YwKpTSv7MAazpSDsnSQLJcthovFjTYE2JKwMakpu6IZLM/zVT5zt934jVQOnpqVz8J3y7VOGxLZN3c64/GgsAl/DN1gPRWc9fwwBZB6ICCmn1zPNdiPTMh1Nh1DsoJvBcwzfs7N5EOQLQ0aFH4aDIaI8QFHrUBSqkNM0IHTsD3XaUC4FhyWLfJSsJmO90Yufper/l7Ro4kcT37vcjiVi2n4uZ3xlamqN/wruGL68qnuZDU9zGQpThHawcsYizCEMJTykBA1TguSBFKTv2fTqngvlBqKkNJIwDn0NoU8A6Gn5Rq2ocmiIAXa5Sb0C0/h8o6oP31+v3pMWzrmqEG83Eu80b+fy2HdWpkmnXJ266nG4V3AssoTDENPB9ERdpIqkBsDjLETiU4ZPsK1mu0l+lpU4DqeK/HKkyAwjEqJZO9NrY5c86oSt08QSduMA5vjPL3L034gf3zgjLX7Tz6j2VBSG+9QVXSG0Po1TkQNw2YM4sLAzIq6niszDiz3Pmwo45gqtxBhm44nPqefAlVgu4FTJOhbAUNRy0OkKOHFZaJOtQRBYGZRE4Yx7fXsNzon+JeFnBEbzRc5herjFrDLMLQbbLIADv3ogfkHrIuwTp9pA8FKRKeWO4zUHLUcKohxE6JmueS9pcbIu7cjxOWbqvqWAlmUx75JINFhuumYZq40cDI0HbBwOAICvt6eBn+FNyg9uyYucZZRbSg/fqy1F3Rz7mZedW7W6LsBVwgH4LQIOsmeTIZb7GNodg4qBIst9lppiSRcKhCntaMGBIVvWpKIQzdsF27BDp6kNw9olLX80qsZhp++/H+9QXpi6d/oifr6Fy90OUYru7QDxzP7Gfrj79XdI2ZvxpHpn0BgH/bCEgmMuy+HSPopBzXffinHz5PP6ygeYED485SiBVpO2gyZCObGk5RNIfOmbsXkIUIsS/kF0o+rna1uX4IMXOOc+QC87UmHUO17Rw6TqQ0jsKfxLEPg2MmLUTWCLFclXuhV9OereFQ5UM0rGzAYaOVeMqsEYbCZH2Mic6rGKhCnrPFPol19Zx8C3e/nLat/Czc/PpCVv2qSfbCshtxetFG4vZ6P2M+uKE5DO87GPn4IvQUzAXTIkGLtWOYa5ByB8lEyM9QGE6NDRUlEaR0TkhVLwHI6DK6npxJGp0TKxXtPmMb7u/yOgvo6Bn6c3pQYp7mjNob3e0SJkPDO/dhR+rO08jPxpeM9gfw1Fu49LO0jsnepF0xXbSanlhaKiaRNlMDOUm9p27EZPlOOAxtGFN1L58+/9+GGC1k3w+3X8YME1OLPHtf3To7BPT59y8Py98dXsV+DQ8HrsYcdhMky24PEVMP7me14bytHGSGEkyz1XE6bj3IAoXObtdNBaYtm8MTgocMDxAQB+jbMPaxGW9vr7ULo+LV52M/5QI3+w4GlVnl4ToEzt7PkHYcBPAOskjMaxqA/C27J4d4qFI8YJwfEgXRw02OM4FEiENgffM8ETS8wWzgaw+bsD/OUt0G38AkhKeDrXwk+I1j/GD0jhVfjxt+9IZ/QMcLTFuz1asx1M/8j5E9OT/Cvn9VEYoOdjMI/AYoC/H1fticHCj1t1tbhc+6hiSmBEOagqSAH/2yiDjz8EkBL+ykZ7BW5S/qFKXQvxx3d+B32+jn13WnQmfvj/L6f8ZUyA4cZj9qWTUj1hL4impNbAPtiN98JhYw8s45NQ2y84ctRbXesx6PhFye7HUqv9WBpID2HleCS1d34kLTsdv/c2VsYyMJaBsQyMZWAsA2MZGMvAWAbGMjCWgbEM/CVl4P8DcVGO0TX2w40AAAAASUVORK5CYII=";

// src/entry.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var paths = {
  "wtt-bot-tasks": "M9 5h11M9 12h11M9 19h11M2 5l1.5 1.5L6 3M2 12l1.5 1.5L6 10M2 19l1.5 1.5L6 17",
  "wtt-creation-workbench": "M14 5l5 5M4 15L16 3q1.5-1.5 3 0l2 2q1.5 1.5 0 3L9 20l-6 1zM13 21h8",
  "wtt-wanalysis": "M3 5v15h18M6 15l5-6 4 3 6-8M16 4h5v5",
  "wtt-course-exam": "M9 4H5v17h14V4h-4M9 2h6v4H9zM9 12l2 2 4-4M9 17h6",
  "wtt-knowledge": "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
  slides: "M2 4h20M4 4v12h16V4M12 16v5M8 21h8M8 12l3-3 3 2 2-3",
  down: "M6 9l6 6 6-6",
  next: "M5 12h14M13 6l6 6-6 6",
  add: "M5 12h14M12 5v14",
  dots: "M5 12h.3M12 12h.3M19 12h.3",
  restore: "M3 4h18v4H3zM5 8v12h14V8M12 17v-6m-3 3 3-3 3 3",
  history: "M3 5v5h5M3 10a9 9 0 1 1 2 8M12 7v5l3 2",
  bots: "M7 7h10q3 0 3 3v7q0 3-3 3H7q-3 0-3-3v-7q0-3 3-3zM12 7V3M10 3h4M9 12v2M15 12v2M2 12v3M22 12v3",
  folder: "M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z"
};
function Glyph({ name: name2, size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: size,
      height: size,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: paths[name2] })
    }
  );
}
var storageKey = "wtt-bot.workspace";
function lastWorkspace() {
  try {
    return localStorage.getItem(storageKey) || "";
  } catch {
    return "";
  }
}
function recentConversation(id2) {
  try {
    return localStorage.getItem("wtt-bot.native." + id2);
  } catch {
  }
}
function rememberWorkspace(id2, sessionId, native = false) {
  try {
    localStorage.setItem(storageKey, id2);
    if (native) localStorage.setItem("wtt-bot.native." + id2, sessionId);
    if (sessionId) localStorage.setItem("wtt-bot.recent." + id2, sessionId);
  } catch {
  }
}
var titleOf = (w) => w.title === "default-workspace" ? "\u9ED8\u8BA4\u5DE5\u4F5C\u533A" : w.title || w.path.split("/").filter(Boolean).at(-1) || w.path;
function label(w, items) {
  return items.some((x) => x.id !== w.id && titleOf(x) === titleOf(w)) ? titleOf(w) + " \xB7 " + w.path : titleOf(w);
}
function Entry({ api: api2, activate }) {
  const [items, set] = (0, import_react.useState)(null);
  const [error, notify] = (0, import_react.useState)("");
  const [term, search] = (0, import_react.useState)("");
  const [busy, lock] = (0, import_react.useState)(false);
  async function run(action2, workspace, signal) {
    notify("");
    lock(true);
    try {
      let recent;
      if (action2 === "entry" && workspace) {
        try {
          recent = localStorage.getItem("wtt-bot.recent." + workspace);
        } catch {
        }
      }
      if (action2 === "open") recent = recentConversation(workspace);
      const result = await api2(action2, { workspace, recent }, signal);
      if (signal?.aborted) return;
      if (result.sessionId) await activate(result);
      else set(result.items);
    } catch (e) {
      if (!signal?.aborted) notify(e.message);
    } finally {
      if (!signal?.aborted) lock(false);
    }
  }
  (0, import_react.useLayoutEffect)(() => {
    const abort = new AbortController();
    run("entry", lastWorkspace(), abort.signal);
    return () => abort.abort();
  }, []);
  const filtered = items?.filter(
    (w) => (titleOf(w) + " " + w.path).toLowerCase().includes(term.trim().toLowerCase())
  );
  if (!items && !error)
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", { className: "wtt-bot-home", "aria-busy": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "status", children: "\u6B63\u5728\u6253\u5F00\u5C0F\u74E6\u2026" }) });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", { className: "wtt-bot-home", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { src: wattter_agent_default, width: "42", height: "42", alt: "" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: !items?.length ? "WTT Bot" : "\u548C\u5C0F\u74E6\u5728\u54EA\u4E2A\u5DE5\u4F5C\u533A\u804A\uFF1F" }),
    items?.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { disabled: busy, variant: "primary", onClick: () => run("init"), children: "\u521B\u5EFA\u5DE5\u4F5C\u533A ~/WTT Bot" }),
    !!items?.length && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      items.length > 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        import_dsh_client_ui_primitives.Input,
        {
          placeholder: "\u641C\u7D22\u5DE5\u4F5C\u533A",
          "aria-label": "\u641C\u7D22\u5DE5\u4F5C\u533A",
          value: term,
          onChange: (e) => search(e.target.value)
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "wb-spaces", role: "group", "aria-label": "\u5DE5\u4F5C\u533A", children: [
        filtered.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            disabled: busy,
            title: w.path,
            "data-workspace": w.id,
            onClick: () => run("open", w.id),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "folder", size: 19 }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { dir: "auto", children: label(w, items) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "next" })
            ]
          },
          w.id
        )),
        !filtered.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u6CA1\u6709\u5339\u914D\u7684\u5DE5\u4F5C\u533A" })
      ] })
    ] }),
    error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { role: "alert", children: [
      error,
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", disabled: busy, onClick: () => run("list"), children: "\u91CD\u65B0\u9009\u62E9" })
    ] })
  ] }) });
}
var management = [
  { id: "manage", label: "\u673A\u5668\u4EBA\u7BA1\u7406", icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "bots" }) },
  { id: "agents", label: "\u56E2\u961F\u80FD\u529B", icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "bots" }) },
  { id: "learning", label: "\u8BB0\u5FC6\u4E0E\u5B66\u4E60", icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "history" }) },
  { id: "channels", label: "\u7B2C\u4E09\u65B9\u8FDE\u63A5", icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconLinkOutlineRegular, { size: 16 }) }
];
function Management({
  api: api2,
  activate,
  workspace,
  manage,
  addBot,
  notify,
  channels,
  learning,
  capabilities: capabilities2
}) {
  const [visible, show] = (0, import_react.useState)(false);
  const [busy, lock] = (0, import_react.useState)(false);
  const [items, set] = (0, import_react.useState)();
  function toggle2() {
    if (!visible)
      api2("list").then((r) => set(r.items)).catch((e) => notify(e.message));
    show((v) => !v);
  }
  async function select(key) {
    show(false);
    if (key === "learning") return learning();
    if (key === "channels") return channels();
    if (key === "create") return addBot();
    if (key === "manage") return manage();
    if (key === "capabilities" || key === "agents") return capabilities2(key);
    if (busy) return;
    lock(true);
    notify("");
    try {
      await activate(
        await api2("open", {
          workspace: key.slice(3),
          recent: recentConversation(key.slice(3))
        })
      );
    } catch (e) {
      notify(e.message);
    } finally {
      lock(false);
    }
  }
  const actions = [
    { id: "create", label: "\u65B0\u5EFA\u673A\u5668\u4EBA", icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "add" }) },
    ...management,
    { id: "capabilities", label: "\u63D2\u4EF6\u72B6\u6001", icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "dots" }) }
  ];
  if (items?.length > 1)
    actions.push({
      id: "spaces",
      label: "\u5207\u6362 DSH \u5DE5\u4F5C\u533A",
      icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "folder" }),
      submenu: items.map((w) => ({
        id: "ws:" + w.id,
        label: label(w, items),
        disabled: w.id === workspace
      }))
    });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    import_dsh_client_ui_primitives.Menu,
    {
      open: visible,
      onClose: () => show(false),
      autoFocus: true,
      portal: true,
      side: "top",
      anchor: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        import_dsh_client_ui_primitives.Button,
        {
          type: "button",
          size: "sm",
          variant: "ghost",
          className: "wt-manage",
          title: "\u7BA1\u7406",
          "aria-label": "\u7BA1\u7406",
          "aria-haspopup": "menu",
          "aria-expanded": visible,
          disabled: busy,
          onClick: toggle2,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconSettingsOutlineRegular, { size: 17 }),
            "\u7BA1\u7406",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "down", size: 12 })
          ]
        }
      ),
      items: actions,
      onSelect: select
    }
  );
}
var glyphs = {
  lesson: "slides",
  exam: "wtt-course-exam",
  writer: "wtt-creation-workbench",
  reader: "wtt-knowledge",
  analyst: "wtt-wanalysis"
};
function Face({ bot, size = 29 }) {
  if (bot?.id === "xiaowa" && !bot.avatar)
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { className: "wt-logo", src: wattter_agent_default, width: size, height: size, alt: "" });
  const glyph = bot?.avatar || bot?.kind;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "span",
    {
      className: "wt-face",
      "data-kind": glyph,
      style: { width: size, height: size },
      "aria-hidden": "true",
      children: bot && glyph === "initial" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { fontSize: Math.round(size * 0.52) }, children: Array.from(bot.alias?.trim() || bot.name?.trim() || "\u540D")[0] }) : bot ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: glyphs[glyph] || "bots", size: Math.round(size * 0.57) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconUsersOutlineRegular, { size: Math.round(size * 0.61) })
    }
  );
}

// src/wechat.mjs
var states = {
  unbound: ["\u672A\u8FDE\u63A5", "idle"],
  preparing: ["\u6B63\u5728\u83B7\u53D6\u4E8C\u7EF4\u7801", "ongoing"],
  scan: ["\u7B49\u5F85\u626B\u7801", "warning"],
  scanned: ["\u8BF7\u5728\u624B\u673A\u4E0A\u786E\u8BA4", "ongoing"],
  pin: ["\u7B49\u5F85\u6821\u9A8C", "warning"],
  connecting: ["\u5DF2\u7ED1\u5B9A\uFF0C\u6B63\u5728\u8FDE\u63A5", "ongoing"],
  online: ["\u5DF2\u8FDE\u63A5", "done"],
  expired: ["\u6388\u6743\u5DF2\u8FC7\u671F", "error"],
  retrying: ["\u6B63\u5728\u91CD\u8FDE", "ongoing"],
  elsewhere: ["\u5DF2\u5728\u53E6\u4E00\u53F0 DSH \u8FD0\u884C", "warning"]
};
var isPairing = (phase) => ["preparing", "scan", "scanned", "pin"].includes(phase);
var unavailable = "\u8BF7\u5B89\u88C5\u6216\u542F\u7528 WTT \u521B\u4F5C\u5DE5\u4F5C\u53F0\uFF0C\u5DF2\u6709\u5B89\u88C5\u53EF\u68C0\u67E5\u66F4\u65B0\u3002";
function payload(action2, input) {
  const { projectId, canvasId, pairingId, parentProjectId, pin } = input;
  switch (action2) {
    case "status":
      return {};
    case "disconnect":
      return { routeVersion: input.routeVersion };
    case "connect":
    case "pair":
      return { canvasId: canvasId || void 0, routeVersion: input.routeVersion };
    case "parent":
      if (!parentProjectId) throw Error("\u8BF7\u9009\u62E9\u5B58\u653E\u76EE\u5F55");
      return { parentProjectId, routeVersion: input.routeVersion };
    case "cancel":
    case "pin":
      if (!pairingId) throw Error("\u8BF7\u91CD\u65B0\u83B7\u53D6\u4E8C\u7EF4\u7801");
      if (action2 === "cancel") return { pairingId };
      if (typeof pin !== "string" || !/^\d{1,10}$/.test(pin))
        throw Error("\u8BF7\u8F93\u5165\u624B\u673A\u5FAE\u4FE1\u663E\u793A\u7684\u6570\u5B57\u6821\u9A8C\u7801");
      return { pairingId, pin };
    default:
      throw Error("\u4E0D\u652F\u6301\u7684\u5FAE\u4FE1\u64CD\u4F5C");
  }
}
async function wechat(action2, input = {}, signal, base = document.baseURI) {
  const url = new URL("api/wtt-creation-workbench", base);
  const data = payload(action2, input);
  if (input.projectId && (action2 === "connect" || action2 === "pair"))
    url.searchParams.set("projectId", input.projectId);
  const res = await fetch(url, {
    method: "POST",
    mode: "same-origin",
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    signal,
    headers: { "Content-Type": "application/json", "X-WTT-WeChat": "1" },
    body: JSON.stringify({ action: "project-wechat-" + action2, data })
  });
  const value = await res.json().catch(() => null);
  if (res.status === 404 || res.status === 405 || !value) throw Error(unavailable);
  if (!res.ok || value.ok === false) {
    const message = typeof value.error === "string" ? value.error : value.error?.message;
    throw Error(message || "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u5FAE\u4FE1\u8FDE\u63A5\uFF0C\u8BF7\u91CD\u8BD5");
  }
  if (!Object.hasOwn(states, value.phase) || !Array.isArray(value.projects) || typeof value.bound !== "boolean")
    throw Error(unavailable);
  return value;
}
function projectLabel(projects, current) {
  return projects.some((p) => p.id !== current.id && p.name === current.name) ? current.name + " \xB7 " + current.path : current.name;
}

// src/delivery-plan.mjs
var picture = /配(?:好|上|齐)?(?:[0-9一二两三四五六七八九十]+张)?图|插图|图文并茂|图文稿|封面图/;
var poster = /海报|宣传图/;
var word = /(?<![a-z])(?:word|docx?)(?![a-z])/iu;
var deck = /(?<![a-z])pptx?(?![a-z])|幻灯片|课件/iu;
var excluded = /[@＠]|画布|工作台|插件|交易|发出去|发到|转发|群发|付款|转账|等我确认|确认后再|待我确认|假如|如果|比如说|复述|模拟一下|只聊|先聊|请勿|禁止|别做|不执行|上网|保存到|写入|脚本|视频|音频|附件|原文|文件夹|路径|读取|上传|发给|发布|发送|删除|替换|覆盖|权限|付费|购买|外发|联网|调用接口|记住|忘记|^[/`“「]|引用|举例|假设|只讨论|仅讨论|先讨论|先不|先别|不做|暂停|停止|取消|不需要|不要(?!再找我)|无需|不用|只要文字|仅文字|纯文|建议|提示词|[?？]|^(?:如何|怎么|能否|可以|请问|为什么)|是否|怎样|能不能|只想了解|用什么|吗[。！! ]*$/iu;
function deliveryPlan(text) {
  if (typeof text !== "string" || text.length > 2e3) return;
  const s = text.trim().normalize("NFKC").replace(
    /(?:不要|不用|无需|不需要)(?:我|再|每步|每一步|逐步|逐项|反复|多次|手动){0,5}(?:确认|审批|过问|问我|询问)/gu,
    ""
  ).replace(/《([^》\n]{1,100})》/gu, "\u9009\u9898");
  if (!/^(?:(?:小瓦|现在|请你?|麻烦你?|帮我|为我|给我|直接|我要|我想|需要|替我|来|先|全权委托)[ ,、:]*){0,7}(?:写|创作|撰写|做|制作|开发|设计|准备|交付|输出|生成|整理|完成|起草|编写|策划|导出|一份|一篇|一套)/u.test(
    s
  ) || excluded.test(s))
    return;
  const article = /公众号|文章|推文|图文稿/.test(s);
  const course = /课程|培训|课纲|大纲|提纲|内训|讲师手册|学员手册/.test(s);
  if (!article && !course) return;
  const illustrations = article && picture.test(s);
  const manuals = ["\u8BB2\u5E08\u624B\u518C", "\u5B66\u5458\u624B\u518C"].filter((k) => s.includes(k));
  if (!illustrations && !poster.test(s) && !word.test(s) && !manuals.length) return;
  if (article && /课程大纲|课纲|课件|讲师手册|学员手册/.test(s)) return;
  if (/出题|试题|题库|pdf|xlsx|excel|zip以外|视频|网页|html|动画|音频|配音|逐字稿|真[人实]照片|摄影|写实|生图|即梦|midjourney|png|jpe?g/i.test(
    s
  ))
    return;
  const requestedPages = s.match(
    /(\d{1,3})\s*页(?:的)?(?:可编辑)?\s*(?:pptx?|幻灯片|课件)|(?:pptx?|幻灯片|课件)[^\d\n]{0,6}(\d{1,3})\s*页/i
  );
  const items = [];
  function add(id2, label2, name2, dependsOn = [1]) {
    items.push({ id: id2, label: label2, name: name2, dependsOn, state: "pending" });
  }
  add("body", article ? "\u6587\u7AE0\u6B63\u6587" : "\u8BFE\u7A0B\u5927\u7EB2", article ? "\u6587\u7AE0.md" : "\u8BFE\u7A0B\u5927\u7EB2.md", []);
  if (word.test(s)) add("word", "Word \u6587\u6863", article ? "\u6587\u7AE0.docx" : "\u8BFE\u7A0B\u5927\u7EB2.docx");
  if (deck.test(s)) {
    add("slides", "\u53EF\u7F16\u8F91\u8BFE\u4EF6", "\u8BFE\u4EF6.pptx");
    if (requestedPages) items.at(-1).pages = Number(requestedPages[1] || requestedPages[2]);
  }
  for (const k of manuals) add(k, k, k + ".docx");
  if (poster.test(s)) add("poster", "\u5BA3\u4F20\u6D77\u62A5", "\u5BA3\u4F20\u6D77\u62A5.svg");
  if (illustrations) {
    const count = s.match(/(\d+|[一二两三四五六七八九十]+)\s*张(?:正文)?(?:配图|插图|图)/u)?.[1];
    const n = count ? Number(count) || "\u96F6\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341".indexOf(count.replace("\u4E24", "\u4E8C")) : /只配封面|只要封面/.test(s) ? 0 : 2;
    if (n < 0 || n > 10 || count === "0") return;
    add("cover", "\u5C01\u9762", "\u5C01\u9762.svg");
    for (let i = 1; i <= n; i++) add("figure" + i, "\u63D2\u56FE " + i, "\u63D2\u56FE" + i + ".svg");
  }
  if (items.length === 1) return;
  add(
    "bundle",
    "\u6838\u5BF9\u5E76\u6253\u5305",
    article ? "\u56FE\u6587\u7A3F.zip" : "\u8BFE\u7A0B\u8D44\u6599.zip",
    items.map((_, i) => i + 1)
  );
  return items;
}
function fileIntent(goal) {
  const outputs = deliveryPlan(goal);
  if (!outputs) return;
  return {
    kind: "writer",
    goal,
    stages: [],
    chatOnly: true,
    library: /资料库|知识库/.test(goal),
    delegation: {
      type: outputs[0].label === "\u8BFE\u7A0B\u5927\u7EB2" ? "outline" : "text",
      chatOnly: true,
      outputs
    }
  };
}
function textChecklist(goal) {
  const found = [];
  for (const clause of goal.split(/[，,。；;\n]/u)) {
    const list = clause.match(
      /(?:分别|同时|还需|还要|顺便|并|再|最后|请|给我|帮我)*(?:写出|写|输出|交付|提供|制作|附上|补充|完成|生成|整理)(?:一份|一篇|一套|以下|这几项|一段|一封|一个)?[：:\s]*([^。；;\n]+)$/u
    );
    if (!list) continue;
    for (const item of list[1].split(/(?:、|以及|和|与|及|还有|并附上|再写)/u)) {
      const label2 = item.trim().match(
        /(?:会议纪要|行动清单|执行清单|课程简介|招生文案|宣传文案|报名文案|开场白|结束语|主持词|邀请函|通知邮件|邀请邮件|复盘报告|复盘清单|培训方案|实施方案|演讲稿|发言稿|讲师简介|课程介绍|宣传短文|学员须知|检查清单|项目计划|活动方案|常见问题|问答清单)$/u
      )?.[0];
      if (label2 && !found.includes(label2)) found.push(label2);
    }
  }
  if (found.length >= 2 && found.length <= 8) return found;
}

// src/delegation.mjs
var englishCounts = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
  " "
);
var englishTens = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
var outline = /大纲|提纲|课程结构|教学纲要/u;
var deck2 = /课件|PPTX?|幻灯片/iu;
var document2 = /开场白|文稿|稿子|文案|讲稿|报告|文章|周报|方案|策划书|策划案|发言稿|演讲稿|教案|培训手册|白皮书|通知稿|邮件|故事|随笔|小说|推文|计划书|会议纪要|行动清单|公众号正文|简报|对照表|评估表|复盘总结|调研问卷|产品说明书|操作指南|项目提案|检查清单/u;
var noWrite = /(?:暂时?|先|请)?(?:不要|不用|不必|无需|不需要|不能|别|禁止|请勿|不)(?:再|自动|直接|现在|帮我|实际|立即){0,3}(?:(?:在|往|向|到)(?:当前|我的|这个|该)?(?:创作)?(?:工作台)?画布(?:上|里|中)?)?(?:保存|另存|存档|落盘|写入|上画布|落画布|放到画布|交付(?!任务))(?:(?:在|至|到)?(?:当前|我的|这个|该)?(?:创作)?(?:工作台)?画布(?:上|里|中)?)?/gu;
var waitToSave = /(?:请|先)?(?:等|待)?(?:我|本人|用户)?(?:先|再)?(?:确认|看过|同意|批准|审核)(?:好|过|通过)?(?:以后|之后|后|完|了|[,，])\s*(?:才可|才能|才|再|方可)?(?:自动|直接)?(?:保存|另存|存档|写入|上画布|落画布|交付)/gu;
var noDeck = /(?:先|暂时?|请)?(?:不要|不用|不必|无需|不需要|别|禁止|请勿|不)(?:再|实际|直接|自动)?(?:做成|做|生成|写|产出|制作|输出|交付|提供|转成)?\s*(?:课件|PPTX?|幻灯片)(?!\s*(?:大纲|提纲))/giu;
var onlyLook = /(?:^|[，,。；;])(?:请)?(?:先给我|先让我|只给我|仅给我)(?:看(?:看|一下)?|确认(?:一下)?|预览)(?:[，,。；;！!\s]|$)/gu;
function withoutRoutineChecks(text) {
  return text.replace(
    /(?:^|[，,。；;！!\n])\s*(?:请)?(?:不要|不用|无需|不必|不需要|别)(?:再)?(?:一步一问|(?:每一步|每步|逐项|逐步|一步步|一步一步|反复|每次|多次|一项项)(?:都)?(?:让我确认|要我确认|找我确认|跟我确认|向我确认|确认|问我|询问我?|请示我?|打断我))(?=\s*(?:[，,。；;！!\n]|$))/gu,
    ""
  ).replace(/^[，,。；;！!\s]+/u, "");
}
function delegationDirective(text) {
  const source = text.replace(noWrite, " ").replace(waitToSave, " ").replace(onlyLook, " ");
  const topic = source.replace(
    /(讲解?|讲清楚|教会|演示|围绕|关于|主题(?:是|为)?|题目(?:是|为)?)[：:\s]*(?:如何|怎样|怎么)/gu,
    "$1\u65B9\u6CD5"
  ).replace(/《(?:如何|怎样|怎么)/gu, "\u300A\u65B9\u6CD5");
  return outline.test(source) ? topic.replace(noDeck, " ") : topic;
}
function previewRequested(text) {
  if (typeof text !== "string") return false;
  if (text.replace(noWrite, "").replace(waitToSave, "") !== text) return true;
  const request = text.replace(
    /(?:不要|不用|无需|不必|不需要)(?:我|再|每步|逐项|反复|手动){0,4}(?:确认|预览|审核)/gu,
    ""
  );
  return /预览|(?:只|仅)(?:发|放|交)?(?:在|到)?(?:本群|群聊|群里)|只(?:在|发在|放在)(?:对话|聊天)|仅(?:在)?(?:对话|聊天)|先(?:给我|让(?:我|本人))?(?:看|过目|确认|审阅)|只给我看|(?:等我|待我|交付前|保存前|写入前|我先|由我|需要我|给我)(?:先|再)?(?:确认|审核|批准)|确认后|再确认|待确认|仅供参考|不落地/.test(
    request
  );
}
var polite = /^(?:小瓦|请你|请|你|现在|那就|直接|麻烦你?|帮我|替我|为我|希望你|全权委托|交给你)[\s，,：:]*/u;
function stripPrefix(text, pattern) {
  let rest = text.trim();
  for (let i = 0; i < 10; i++) {
    const prefix = pattern.exec(rest);
    if (!prefix) break;
    rest = rest.slice(prefix[0].length);
  }
  return rest;
}
var ask = /[?？]|(?:吗|呢|怎么办|行不行|好不好|可以么)[。！!\s]*$|(?:怎么|如何)(?:做|写|生成|制作|设计|列|修改|调整|解决|处理|操作|安排)|怎么样|为什么|怎么办|有什么|有何|是否|有没有|可行吗|写作建议|给我.{0,15}建议|能否|能不能|可不可以|可否|是不是|该不该|怎样才能|想听听|听听你的|你怎么看|你的看法|你的意见|你觉得|写作方法|写法|举个例|给点建议|有什么建议/u;
var discuss = /^(?:我(?:想要?|需要|要|就是想)|想要?|需要|给我|帮我|和我|跟我|让我们|咱们|我们|先|再|只|只是|就|简单|一起){0,4}(?:问|请教|知道|了解|学习|咨询|听|讨论|研讨|看看|讲讲|说说|谈谈|聊|教我|解释|讲解|分析一下|点评|评审|评价|模拟|举例|复述|翻译|想想|如何|怎么|怎样|假如|如果|假设|比如|譬如)/u;
var pause = /取消|停止|暂停|先别|先不|别急|等一下|等一等|等会儿|这句话|转述|假装|比如说|只(?:是|想|需|要)?(?:聊|讨论|研讨|分析|解释|建议|思路|给计划)|仅(?:供)?(?:讨论|研讨|聊天)|(?:今天|这次|现在|暂时)?(?:先)?到(?:这里|这儿|此|这吧)|(?:暂时|稍后|改天|以后|明天|下次)再说|换个话题/u;
var negated = /(?:别|不要|不用|不必|不希望|不需要|不想|不许|不能|无需|请勿|禁止|不)(?:再|你|帮我|现在|直接|真的|实际|自动|马上|继续|先|替我){0,5}(?:写|做|生成|执行|动|交付任务|启动|调用|创建|制作|改|出稿|派|委托|继续|整理|设计|产出)/u;
var conversation = /^(?:太好了|很好|挺好|太棒了|太赞了|太感谢|非常好|辛苦了|谢谢|收到|明白了|好的|可以了|没(?:有|啥|什么|别的)?(?:问题|意见|其他|别的|事了|需要|要求|要改|要补充)|没事|不用改|不需要改|没了|算了|知道了|做得好|满意了|没毛病|就这样)(?:了|啦|吧)?[，,。!！…\s]*$/u;
function delegatedConsultation(text) {
  if (fileIntent(text) && !risk.test(text) && !pause.test(text) && !negated.test(text)) return false;
  if (typeof text !== "string" || !text.trim() || text.length > 2e3) return true;
  const request = stripPrefix(delegationDirective(text), polite).replace(
    /(?:其他|其它|其余)(?:的|内容|条目)?(?:都)?(?:不要动|不要改|不动|不改|保持不变)[。！!\s]*$/u,
    ""
  );
  if (risk.test(text)) return true;
  const question = request.replace(/《[^《》\n]{1,100}》/gu, "\u6807\u9898");
  if (!request || /^(?:[“「『"'‘>\x60/]|请问|打开|查看|切换|等我确认|待我确认|我确认后再)/u.test(request))
    return true;
  if (ask.test(question) || pause.test(request) || negated.test(request)) return true;
  const clauses = request.split(/[，,。；;！!\n]/u).map((s) => s.trim()).filter(Boolean);
  return !clauses.length || clauses.every((s) => conversation.test(s)) || clauses.some((s) => discuss.test(stripPrefix(s, polite)));
}
var risk = /发送|发给|群发|外发|发表|发布|上传|转发|购买|付费|付款|扣费|删除|清空|移除|覆盖|替换原|改权|更改权限|授权给|开通|允许访问|运行|执行代码|安装插件|交易|下单|密码|令牌|密钥|授权码|(?:调整|修改|改动|设置|更改|新建|创建|切换|重命名|添加|更新|换个|更换|改成).{0,12}(?:机器人|助手(?:的)?名|模型配置|群聊|昵称|权限|工作区|账号|密码|设置|插件|群主|群名|记忆库|知识库|技能配置|Bot\b)/iu;
var unrelated = /剧本|拍摄|短剧|脚本|分镜|视频提示词|小小瓦|网页|可交互|动画|插件|看板|出题|组卷|试卷|选择题|行情|股票|股价|编程|HTML|[.](?:docx?|xlsx?|pdf|pptx?)\b|导出|上网|联网|实时|最新数据|读取文件|附件|原文件|根据原文|画布上|上一张卡|当前卡/i;
var memory = /^(?:请|我想|帮我|麻烦|你|小瓦|以后|今后|再|给我|一定要|务必|[，,：:\s]){0,8}(?:记住|记下|记得|记一下|忘记|别记|不要记|不要保存到记忆|写到记忆|保存到记忆|查看记忆|修改记忆)/u;
function mayDelegate(text) {
  return !delegatedConsultation(text) && !/[＠@]/.test(text) && !memory.test(text) && !unrelated.test(delegationDirective(text));
}
var revisionPrefix = /^(?:这次|本次|这版|刚才|刚刚|这份|上一版|大纲|讲稿|报告|文案|稿子|这篇|文章|内容|整体|感觉|我觉得|我感觉|我认为|我|有点|还是|这里|现在|把|再)[\s，,：:]*/u;
var revision = /^(?:缩(?:到|短|成|减)|压缩|改(?:成|为|下|一下|一版|得|动|写|短|长|回|到)|修改|调整|换(?:成|个|一|种|到)|扩写|补充|补上|加(?:入|上|一点|些|一|个)|删减|精简|去掉|优化|重写|重做|重新(?:写|做|设计|生成)|少(?:点|一|讲|写)|多(?:点|一|讲|写)|太(?:长|短|难|简单|抽象|笼统|复杂|泛|多|少|空|慢|快|专业|口语|理论|啰嗦|单薄|冗长|僵硬|生硬|机械|死板|像|学术|枯燥)|不够|不对|没(?:有|能)(?:包含|体现|提到|说明|写|讲|覆盖|给出|达到|解决|突出|练习|案例|实操|重点|细节|结论|逻辑|例子|时间|时长)|不喜欢|不合适|不是.{1,40}是|不满意|不符合|更(?:短|精炼|具体|实用|口语)|按(?:上面|刚才|前面|刚说|这个|原来)|(?:时长|受众|案例|结构|开头|结尾|第.{1,5}[章节部分]|每节).{0,12}(?:换|改|要|先|加|缩|太|少|多|更))/u;
function feedbackTurn(text) {
  if (!mayDelegate(text) || /(?:另|新|再)(?:写|做|起草|生成)一(?:篇|份|个)|换个话题/u.test(text))
    return false;
  const request = stripPrefix(text, polite);
  if (/^(?:纠正(?:一下|一点)?|更正|纠错)[：:,， ]\s*\S/u.test(request)) return true;
  const parts = request.split(/[，,。；;！!\n]/u).map((s) => s.trim()).filter(Boolean);
  if (/^(?:以后|今后|下次|每次)/u.test(request))
    return parts.some(
      (s) => /^(?:这次|本次|这版|这份)/u.test(s) && revision.test(stripPrefix(s, revisionPrefix))
    );
  if (/^(?:这次|这版|本次|这份)(?:不用|不需要|不要)/u.test(request))
    return parts.slice(1).some((s) => revision.test(stripPrefix(s, revisionPrefix)));
  return /^(?:仅|只|单独)?(?:改|重做|重写|修改|调整|优化)第\s*[0-9一二两三四五六七八九十]+\s*条/u.test(
    request
  ) || revision.test(stripPrefix(request, revisionPrefix)) || /^(?:请|帮我)?(?:只|仅|单独)?(?:把)?(?:这批(?:视频)?提示词|这[0-9一二两三四五六七八九十]*条|第\s*[0-9一二两三四五六七八九十]+\s*条).{0,25}(?:改|换|重写|重做|调整|优化|不好笑|不够)/u.test(
    request
  );
}
var action = /^(?:开发|做|写|起草|列|生成|拟|整理|撰写|创作|编写|制作|输出|准备|设计|策划|交付|规划|提供|来一|出一|完成|产出|出一份|给我|只要|只需|只给我|只做|只写|我要|要一)/u;
var intro = /^(?:我想要?|我需要|再|先|来|只要|想要|需要|只需|仅需|仅要)[\s，,：:]*/u;
var actionAfterSubject = /^(?:为|给|面向|针对|基于|围绕|按照?|用|从|根据|关于|把|以|请用).{1,180}?(?:开发|写|做|拟|设计|列|制作|出一|编写|创作|生成|整理|提供|完成|交付|起草)/u;
var compound = /(?:然后|再|最后|并且?|接着|→|->|转成|做成|到).{0,16}(?:课件|PPTX?|幻灯片)|(?:课件|PPTX?|幻灯片).{0,15}(?:然后|再|接着|最后|并且?).{0,18}(?:大纲|文章|讲稿|提纲|出题|测试题)/iu;
function pages(goal) {
  const n = goal.normalize("NFKC").match(/([0-9]+|[零一二两三四五六七八九十百]+)\s*页/)?.[1];
  if (!n) return 5;
  if (/^\d+$/.test(n)) return Number(n);
  const digit = (s) => "\u96F6\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D".indexOf(s.replace("\u4E24", "\u4E8C"));
  if (n.length === 1 && n !== "\u5341") return digit(n);
  const tens = /^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(n);
  if (tens) return (tens[1] ? digit(tens[1]) : 1) * 10 + (tens[2] ? digit(tens[2]) : 0);
  return -1;
}
function delegatedText(raw) {
  const files = fileIntent(raw);
  if (files && !delegatedConsultation(raw)) return { ...files, preview: previewRequested(raw) };
  if (!mayDelegate(raw)) return;
  const goal = raw.trim();
  const visible = delegationDirective(goal).trim().replace(/^[，,、：:\s]+/u, "");
  const checklist = textChecklist(visible);
  if (checklist && !deck2.test(visible) && !outline.test(visible))
    return {
      kind: "writer",
      goal,
      stages: [],
      preview: previewRequested(goal),
      library: /知识库|资料库/.test(goal),
      delegation: { type: "text", checklist, chatOnly: true }
    };
  const isOutline = outline.test(visible);
  const isDeck = deck2.test(visible);
  if (!isOutline && !document2.test(visible) && !isDeck) return;
  if (isDeck && (compound.test(visible) || /(?:出|设计|生成)\s*[0-9零一二两三四五六七八九十]*\s*(?:道)?(?:练习|测试|选择)?题/u.test(
    visible
  )))
    return;
  const verb = stripPrefix(visible, polite).replace(
    /^(?:用|使用|调用)?\s*\$?wtt-course-eight-steps-dev(?:\s*技能)?[，,:： ]*/i,
    ""
  );
  const phrase = stripPrefix(stripPrefix(verb, intro), polite);
  const sequential = /^先(?:梳理|提炼|归纳|列出|提取|整理|比较|对比|设计|总结).{1,40}(?:再|然后|最后|接着).{0,100}(?:输出|形成|撰写|整理|交付|完成|写)/u.test(
    visible
  );
  if (!sequential && !action.test(phrase) && !actionAfterSubject.test(phrase) && !/^(?:一份|一个|一篇|一套).{0,100}(?:大纲|提纲|方案|报告|文章|稿子|课件|PPT|幻灯片)/iu.test(
    phrase
  ) && !/^(?:只要|仅要|只需|仅需|我需要|我想要|需要|想要)(?:一份|一个)?[^。！？\n]{0,80}?(?:大纲|提纲|课件|PPT|幻灯片|报告|方案|文章)/iu.test(
    verb
  ))
    return;
  const common = {
    goal,
    stages: [],
    preview: previewRequested(goal),
    library: /知识库|资料库/.test(goal)
  };
  if (isDeck && !isOutline)
    return { kind: "lesson", ...common, pageCount: pages(visible), delegation: { type: "chain" } };
  const subject = verb.replace(
    /(?:课程结构|教学纲要|培训课程|大纲|提纲|课件|培训|课程|教学|企业内训|PPTX?|幻灯片|小瓦|帮我|为我|给我|请|我想要?|需要|只要|只需|开发|做|写|设计|列|一份|一个|一篇|生成|制作|整理|准备|起草|拟|规划|输出|完整|详细|直接|来|给|的|个|份|出|先|分钟|小时|[0-9\s，,。.！!：:])/gi,
    ""
  );
  return {
    kind: "writer",
    ...common,
    delegation: { type: isOutline ? "outline" : "text" },
    ...isOutline && !subject && { needsTopic: true }
  };
}
function outlineFileRequest(text) {
  if (typeof text !== "string" || text.length > 4096) return;
  const ref = /@"([^"\r\n]+\.(?:md|txt))"/iu.exec(text);
  if (!ref) return;
  const instruction2 = text.replace(ref[0], " ").trim();
  if (!/课程|教学|培训|授课|内训|讲师|工作坊/u.test(instruction2)) return;
  const task = delegatedText(
    instruction2.replace(
      /(?:根据|参考|依据|结合|按照?)?(?:这个|这份|该)?(?:附件|原文件|原文)/gu,
      "\u6839\u636E\u8D44\u6599"
    )
  );
  if (task?.delegation.type !== "outline") return;
  return { path: ref[1], task: { ...task, goal: instruction2, needsTopic: false } };
}

// src/story-scope.mjs
function directiveText(text) {
  return text.replace(
    /(?:无需|不要|不用|禁止|不再|不得|不必|不能)(?:再)?(?:重写|改写|改编|重新(?:生成|撰写|创作)|新写|重做)(?:旧|原|已有的?|这份)?(?:剧本|脚本)(?=[，,。；;！!、）)\s]|$)/gu,
    "\u4FDD\u7559\u539F\u7A3F"
  ).replace(
    /(?:不能|不许|不要|禁止|不得)(?:开口)?(?:说话|讲话|说台词|出现台词|拟人化)(?=[，,。；;！!、）)\s]|$)/gu,
    "\u65E0\u53F0\u8BCD"
  ).replace(
    /(?:不要|不必|不用|禁止|不要再|暂不|无需|先不|不得)(?:实际)?(?:生成|制作|输出|渲染)(?:任何)?(?:视频|图片|影片|成片|配音|音频)(?:(?:[和、或及])(?:视频|图片|影片|成片|配音|音频))*(?=[，,。；;！!）)\s]|$)/gu,
    "\u4EC5\u505A\u6587\u5B57"
  );
}

// src/routes.mjs
var panels = [
  ["wtt-creation-workbench", "\u521B\u4F5C", "\u521B\u4F5C\u5DE5\u4F5C\u53F0"],
  ["wtt-wanalysis", "\u80A1\u7968", "\u80A1\u7968\u5206\u6790"],
  ["wtt-course-exam", "\u9898\u5E93", "\u9898\u5E93"],
  ["wtt-knowledge", "\u77E5\u8BC6\u5E93", "\u8BB0\u5FC6\u77E5\u8BC6\u5E93"]
];
var routes = [
  /^(创作|画布|创作画布|创作工作台|工作台)$/,
  /^(股票|股票分析|股市|行情|股票行情|自选股|股票自选列表|自选列表)$/,
  /^(题库|考试|练习题库)$/,
  /^(记忆|记忆库|知识库|记忆知识库)$/
];
function route(text) {
  const command = text.trim().replace(/^(小瓦[，, ]*)?(请)?(帮我|给我)?/, "").replace(/[。！! ]+$/, "");
  if (/^(做|制作|生成|创建)(一份|一个)?(课件|PPT)$/i.test(command)) return panels[0][0];
  const request = command.match(
    /^(?:打开|展开|切换到|切到|进入|查看|看看|看一下|看)(?:右侧的?)?(.+)$/
  );
  if (request) return panels[routes.findIndex((re) => re.test(request[1]))]?.[0];
}
var nativeRequest = (request) => !/[@＠]/.test(request) && /网页|HTML|互动看板|交互看板|仪表盘|数据看板|动画|可交互|插件|技能|[a-z]+-[a-z]+/i.test(request);
function watchCommands(source, open, space, delegated = () => false) {
  let last = -1;
  return source.subscribe(() => {
    const { change } = source.getSnapshot();
    if (change.kind !== "append") return;
    for (const { event } of change.entries) {
      if (event?.type !== "user/message" || event.data.source.kind !== "user" || event.seq <= last)
        continue;
      last = event.seq;
      const { content } = event.data;
      if (content.length !== 1 || content[0].type !== "text") continue;
      const request = space && spaceCommand(content[0].text);
      if (request) {
        space(request);
        continue;
      }
      if (event.data.source.rpcId && (deliveryIntent(content[0].text) || projectCandidate(content[0].text) || delegatedText(content[0].text)?.kind === "writer" || delegated() && (outlineFileRequest(content[0].text) || delegatedText(content[0].text) || feedbackTurn(content[0].text)))) {
        continue;
      }
      if (nativeRequest(content[0].text) && !profileCommand(content[0].text) && !workbenchCommand(content[0].text))
        continue;
      const task = profileCommand(content[0].text) || workbenchCommand(content[0].text) || taskCommand(content[0].text);
      if (task) {
        open(taskPanel, task);
        continue;
      }
      const panel = route(content[0].text);
      if (panel) open(panel);
    }
  });
}
var taskPanel = "wtt-bot-tasks";
function suggestedMission(name2) {
  if (!name2) return "";
  if (/(课程|课件|教学).*(评审|审校|审核|质检|点评)/.test(name2))
    return "\u5BA1\u9605\u8BFE\u7A0B\u76EE\u6807\u3001\u5185\u5BB9\u548C\u7EC3\u4E60\u662F\u5426\u4E00\u81F4\uFF0C\u6307\u51FA\u5177\u4F53\u95EE\u9898\uFF0C\u5E76\u7ED9\u51FA\u53EF\u64CD\u4F5C\u7684\u4FEE\u6539\u5EFA\u8BAE\u3002";
  if (/(课程|课件|教学|教研|培训)/.test(name2))
    return "\u6839\u636E\u5B66\u5458\u3001\u573A\u666F\u548C\u5B66\u4E60\u76EE\u6807\u8BBE\u8BA1\u8BFE\u7A0B\uFF0C\u5B89\u6392\u6559\u5B66\u5185\u5BB9\u3001\u6848\u4F8B\u4E0E\u7EC3\u4E60\uFF0C\u7ED9\u51FA\u68C0\u9A8C\u5B66\u4E60\u6548\u679C\u7684\u65B9\u6CD5\u3002";
  if (/命题|出题|题库/.test(name2)) return "\u56F4\u7ED5\u6307\u5B9A\u6750\u6599\u8BBE\u8BA1\u7EC3\u4E60\uFF0C\u6838\u5BF9\u9898\u610F\u3001\u7B54\u6848\u3001\u89E3\u6790\u548C\u539F\u6587\u4F9D\u636E\u3002";
  if (/商业模式|商业顾问/.test(name2))
    return "\u68B3\u7406\u76EE\u6807\u5BA2\u6237\u3001\u4EF7\u503C\u4E3B\u5F20\u3001\u6536\u5165\u548C\u6210\u672C\uFF0C\u8BC6\u522B\u5173\u952E\u5047\u8BBE\uFF0C\u63D0\u51FA\u53EF\u9A8C\u8BC1\u7684\u4E0B\u4E00\u6B65\u3002";
  if (/编辑|审稿|校对/.test(name2))
    return "\u68C0\u67E5\u6587\u7AE0\u7684\u7ED3\u6784\u3001\u8BBA\u636E\u548C\u8868\u8FBE\uFF0C\u6807\u6CE8\u5177\u4F53\u95EE\u9898\uFF0C\u4FDD\u7559\u539F\u610F\u5E76\u7ED9\u51FA\u4FEE\u6539\u793A\u4F8B\u3002";
  if (/研究|调研|分析/.test(name2))
    return "\u6F84\u6E05\u7814\u7A76\u95EE\u9898\uFF0C\u6838\u5BF9\u6750\u6599\u6765\u6E90\uFF0C\u533A\u5206\u4E8B\u5B9E\u4E0E\u63A8\u65AD\uFF0C\u5217\u51FA\u7ED3\u8BBA\u548C\u6709\u5F85\u9A8C\u8BC1\u7684\u4FE1\u606F\u3002";
  return "\u4EE5" + name2 + "\u7684\u8EAB\u4EFD\u534F\u52A9\u6211\uFF0C\u5148\u660E\u786E\u76EE\u6807\u548C\u7EA6\u675F\uFF0C\u518D\u7ED9\u51FA\u5177\u4F53\u5EFA\u8BAE\u548C\u4E0B\u4E00\u6B65\u884C\u52A8\u3002";
}
function profileCommand(text) {
  if (typeof text !== "string" || text.length > 1600 || /[\r\n？?]/u.test(text)) return;
  const goal = text.trim().replace(/^(?:小瓦[，,、：:\s]*)?(?:请|麻烦)?(?:你)?\s*(?:帮我|为我|给我|帮忙)?\s*/u, "").replace(/[。！! ]+$/u, "");
  if (/(吗|么|呢|行不行|好不好|如何|怎么做|有什么用|要多少钱)$|[，,；;。]\s*(再|同时|然后)(打开|进入|切换|帮我|建|创建|发布)/u.test(
    goal
  ))
    return;
  const match = goal.match(/^(?:创建|新建|新增|添加|建)\s*(?:一?[个位名])?\s*(.*)$/u);
  if (!match || !match[1] || /^(?:不要|不需要|别|取消|能否|如何|怎么|可以吗)/u.test(match[1]))
    return;
  const raw = match[1];
  const parts = raw.split(/[，,；;。]/u);
  let title = parts.shift().trim();
  const head = /^(?:机器人|智能体|bot)(?=$|[：:\s]|名叫|取名|叫|名为|名字|名称)[：:\s]*/i;
  const explicit = head.test(title) || /(?:机器人|智能体|助手|bot)$/i.test(title);
  if (/(?:指南|文档|视频|宣传片|手册|案例|教程|操作步骤|介绍|功能|模型|名单|设置|方案|页面|项目|课件|文章|脚本|报告|课程|PPTX?)$/i.test(
    title
  ) && !/[：:「“"《]/.test(title))
    return;
  if (/^(?:机器人|智能体|bot)$/i.test(title) && /^(?:名叫|取名|叫|名为|名字|名称)/u.test(parts[0]?.trim() || ""))
    title = parts.shift().trim();
  const mission = parts.join("\uFF0C").replace(/^\s*(?:职责(?:是|为)?|专门负责|负责|用于|主要负责|专门用来|用来)[：:\s]*/u, "").trim();
  title = title.replace(head, "").replace(/^(?:名叫|取名为?|叫做?|名为|名字(?:是|叫)?|名称(?:是|为)?)[：:\s]*/u, "").replace(/(?:的)?\s*(?:机器人|智能体|bot)$/i, "").trim().replace(/^[“「『"《]([^”」』"》]+)[”」』"》]$/u, "$1").trim();
  if (!explicit && !/(员|师|顾问|助理|专家|教练|搭档|管家|主编|总监|编辑|秘书|研究者|小编|老师|经理|架构师|导师|审校|陪练|策划|分析官|评委|翻译官)$/u.test(
    title
  ))
    return;
  if (!explicit && /(?:文章|报告|方案|指南|大纲|教程|名单|岗位|课程介绍|表格|脚本|故事|课件|PPT|培训)的/u.test(
    title
  ))
    return;
  if (title.length > 36 || /[@＠，,。；;：:、\p{Cc}]/u.test(title) || mission.length > 1200) return;
  if (!title && !explicit) return;
  return { view: "manage", create: { name: title, mission: mission || suggestedMission(title) } };
}
function workbenchCommand(text) {
  if (typeof text !== "string" || text.length > 2e3 || /[\r\n]/.test(text)) return;
  const phrase = text.trim().replace(/^(?:小瓦[，, ]*)?(?:请)?(?:帮我|给我)?/, "").replace(/[。！! ]+$/, "");
  if (/[？?]$|[，,](?:再|同时|然后)(?:打开|进入|切换|帮我)/.test(phrase)) return;
  const direct = phrase.match(/^(?:交给|让|用)(?:创作)?工作台[，,：:\s]*(.*)$/);
  if (direct) return { view: "new", workbench: true, goal: direct[1] };
  if (/^(?:做|画|创作|制作|生成|设计|剪辑|拍摄|绘制|画出|剪一段).*(图片|插画|配图|海报|视频|短片|宣传片|音频|动画|封面|信息图|长图)(?:$|[，,：: ].*)/.test(
    phrase
  ))
    return { view: "new", workbench: true, goal: phrase };
}
function taskCommand(text) {
  if (typeof text !== "string" || text.length > 2e3 || /[\r\n]/.test(text)) return;
  const goal = text.trim().replace(/^(小瓦[，, ]*)?(请)?(帮我|给我)?/, "").replace(/[。！! ]+$/, "");
  if (/^(别|不要|不必|禁止|“|「)|[，,](再|同时|然后)(打开|进入|切换|帮我)/.test(goal)) return;
  if (/^(?:打开|查看|管理|设置|配置)(?:我的)?机器人(?:设置)?$/.test(goal)) return { view: "manage" };
  if (/^(?:打开|查看|看看|跟踪)(?:我的)?任务(?:列表|记录|进度)?$/.test(goal))
    return { view: "history" };
  const page = goal.match(/^第\s*(\d+)\s*页.*(?:出自哪里|来源|出处|引用)[？?]?$/);
  if (page) return { view: "history", page: Number(page[1]) };
  if (/[？?]$/.test(goal)) return;
  const exam = goal.match(
    /^(?:请)?((?:采用|使用|按|根据|用)(?:我(?:已经|已)?确认的)?(?:这一?版|这份课件|该课件|这份材料|所选材料))?[，, ]*(?:出|生成|设计|制作)\s*(\d{1,2}|十)?\s*(?:道)?(?:单选|练习|测试|选择|考试|培训)?题(?:目)?$/
  );
  if (exam)
    return {
      view: "new",
      kind: "exam",
      goal,
      count: exam[2] && exam[2] !== "\u5341" ? Number(exam[2]) : 10,
      adopt: !!exam[1] && /版|课件/.test(exam[1])
    };
  if (/^(?:做|制作|生成|创建|设计|写|撰写|编写|根据|基于|把.+(?:做成|整理成|改成|转成|制成)).*(课件|幻灯片|PPTX?)(?:$|[，,：: ].*)/i.test(
    goal
  )) {
    const n = goal.match(/(\d{1,2})\s*页/);
    return { view: "new", kind: "lesson", goal, ...n ? { pageCount: Number(n[1]) } : {} };
  }
  if (/^(写|起草|撰写|创作|编写|改写|润色|生成|制作|根据|基于).*(文章|稿子|文案|讲稿|脚本|报告|一篇|周报|提纲|大纲|方案|邮件|故事|内容|随笔|小说|策划书|演讲稿|通知稿|通知书)/.test(
    goal
  ))
    return { view: "new", kind: "writer", goal };
  const query = goal.match(/^(?:检索|查询|搜索|查找|查一下)(?:知识库|资料库)[，,：: ]*(.+)$/);
  if (query) return { view: "new", kind: "reader", goal: query[1] };
  const explicit = goal.match(
    /^(?:查看|看看|打开|看一下|看|查)(?:股票|行情)?\s*((?:(?:sh|sz|bj|hk)?\d{5,6})(?:的?行情)?|[\u4e00-\u9fa5]{2,10}的行情)$/i
  );
  if (explicit)
    return {
      view: "new",
      kind: "analyst",
      goal: explicit[1].replace(/的?行情$/, ""),
      period: "daily"
    };
  const symbol = goal.match(
    /^(?:查看|看看|打开|看一下|看|查)(?:我的)?(?:自选股|股票|行情)?\s*([a-zA-Z.]{0,5}\d{5,6}[.a-zA-Z]*|[\u4e00-\u9fa5]{0,10}?)(?:[，, ]*(?:切到|切换到|切|的)?)?(日线|周线)$/
  );
  if (symbol)
    return {
      view: "new",
      kind: "analyst",
      goal: symbol[1],
      period: symbol[2] === "\u5468\u7EBF" ? "weekly" : "daily"
    };
}
function spaceCommand(text) {
  if (typeof text !== "string" || /[\n\r]/.test(text)) return;
  const s = text.trim().replace(/^(小瓦[，, ]*)?(请)?(帮我|给我)?/, "").replace(/[。！!]+$/, "");
  if (/^(?:我?现在|当前|查看|我)?(?:在哪个|的|使用的)?工作区(?:是什么|是哪个|列表)?[？?]?$/.test(s))
    return { type: "list" };
  if (/^(?:回到|返回|恢复|切换到?)默认工作区$/.test(s)) return { type: "default" };
  const name2 = "([^\uFF0C,\u3002\uFF1B;\uFF1F\uFF01?!/\\\\]{1,80})";
  for (const [type, prefix] of [
    ["create", "(?:\u65B0\u5EFA|\u521B\u5EFA)(?:\u4E00\u4E2A)?\u5DE5\u4F5C\u533A[\uFF0C, ]*(?:\u53EB|\u540D\u4E3A)?"],
    ["canvas", "(?:\u9009\u62E9|\u5207\u6362\u5230?|\u5207\u5230)\u753B\u5E03"],
    ["course", "(?:\u9009\u62E9|\u5207\u6362\u5230?|\u5207\u5230)\u9898\u5E93"],
    ["switch", "(?:\u5207\u6362\u5230?|\u5207\u5230|\u8FDB\u5165)(?:\u5DE5\u4F5C\u533A)?"],
    ["locate", "(?:\u628A\u521A\u624D\u7684\u5185\u5BB9|\u628A\u8FD9\u4EFD\u9884\u89C8|\u5C06\u672C\u6B21\u9884\u89C8)?\u4FDD\u5B58\u5230"]
  ]) {
    const m = s.match(new RegExp("^" + prefix + "[ \uFF1A:]*" + name2 + "$"));
    if (m && m[1].trim() && (type !== "switch" || !route(s) && !/(?:^项目 |^画布 |^题库 |^右侧)/.test(m[1])))
      return { type, name: m[1].trim().replace(/^[「“]|[」”]$/g, "") || m[1].trim() };
  }
  const task = s.match(
    /^(?:仅本次|这次)?(?:用|在)\s*(?:工作区)?[「“]?([^，,」”]+)[」”]?\s*[，,]\s*(.+)$/
  );
  const intent = task && taskCommand(task[2]);
  if (["writer", "lesson"].includes(intent?.kind))
    return { type: "once", name: task[1].trim(), task: intent };
}
function deliveryIntent(raw) {
  if (typeof raw !== "string" || raw.length > 2e3) return;
  const goal = raw.trim();
  if (!goal || spaceCommand(goal) || profileCommand(goal) || workbenchCommand(goal)) return;
  const request = goal.replace(
    /(?:不要|不需要|无需|不用)(?:我|再|每步|每一步|逐步|逐项|反复|多次|手动)*(?:确认|授权|审批|过问|问我|询问)/g,
    ""
  );
  if (nativeRequest(request)) return;
  const follow = request.match(
    /(?:课件|PPTX?|幻灯片).*?(?:再|然后|并且?|接着|最后|之后|，|,|→)\s*(?:按(?:这份)?课件|根据课件|基于课件)?\s*(?:出|生成|设计)\s*(\d+|[一二两三四五六七八九十]+)?\s*(?:道)?(?:练习|测试|选择)?题(?:目)?(?:[，,。！!\s]*(?:先预览|仅预览|不入库|先给我看))?[。！!\s]*$/i
  );
  const library = /(?:查找?|检索|搜索|引用|按|根据|基于|参考|从).{0,26}(?:知识库|资料库|手册)/.test(
    request
  );
  const market = /(?:行情|自选股|股票|股价)/.test(request) && /(?:整理|做|写|生成|撰写|制作|输出).*(?:周报|复盘报告|分析报告)/.test(request);
  const excluded2 = [
    /[?？]|能否|能不能|可不可以|怎么|如何|为什么|是否|哪些|吗[。！!\s]*$|是不是|可否|有没有|想了解|行不行|好不好|有办法|可行|的话|能做(?:到)?么/,
    /这句话|这段话|流程介绍|流程说明|操作方法|步骤说明|翻译|复述|模拟|看看|举个例|咨询|解释|分析一下|举例|比如|譬如|假如|假设|如果|提示词|讨论|只想|只要|[“「『"](?:小瓦|帮我|请|先|制作)/,
    /不做|不生成|不执行|别执行|别启动|别生成|暂时不|不要|无需|不用|别做|先别|暂不|不需要|请勿|禁止|取消|停止|等一下|稍后再|先不/,
    /(?:交给|让|用)(?:创作)?工作台|切换到|保存到|外发|转发|发给|发送给|上传|发布|付费|购买|覆盖|替换|删除|改稿|追加版本|入库|出题|原稿|附件|根据资料|视频|海报|https?:\/\//i
  ];
  if (!follow && /(?:再|然后|并|接着|最后).{0,10}(?:出|生成|设计).{0,8}题/.test(request)) return;
  const checked = follow ? request.replace(/不入库(?=[。！!\s]*$)/, "").replace(/出题(?=[，,。！!\s]*(?:仅预览|先预览|先给我看)?[。！!\s]*$)/, "\u547D\u9898") : request;
  if (excluded2.some((re) => re.test(checked))) return;
  const imperative = request.replace(
    /^(?:小瓦[，,：:\s]*)?(?:请你?|麻烦你?)?(?:帮我|给我|替我|我要|我想要|我需要)?\s*/,
    ""
  );
  if (!/^(?:查|检索|搜索|参考|根据|基于|先|从|选题|按|为|针对|面向|做|写|生成|制作|完成|设计|创作|策划|安排|组织|调度|让|用|启动|自动|全自动|一条龙|[＠@])/.test(
    imperative
  ))
    return;
  const kind = /(?:PPTX?|幻灯片|课件)/i.test(goal) ? "lesson" : /文章|文稿|讲稿|文案|报告|脚本|正文|成稿|周报/.test(goal) ? "writer" : null;
  if (!kind || !/(?:帮我从|做|写|整理|生成|制作|完成|设计|创作|交付|输出|产出|撰写|编写|一条龙|全自动|→|->)/i.test(
    goal
  ))
    return;
  if (/不出题|不做题|别出|不再出|不需要出|请勿|勿做|勿写|不交付.*等我|无需生成|暂停|不要执行|先等/.test(
    request
  ))
    return;
  if (follow && !/(?:做|制作|生成|编写|设计|创作|完成|输出).{0,50}(?:课件|PPTX?|幻灯片)/i.test(goal))
    return;
  const chain = !!follow || library && kind === "lesson" && /查|检索|搜索/.test(request) || market && kind === "writer";
  const first = goal.match(/先(.+?)(?:再|然后|接着)/s)?.[1];
  const stages2 = [
    ["\u9009\u9898", /选题|选一个主题|确定主题|策划主题|定主题/],
    ["\u5927\u7EB2", /大纲|提纲|课程结构|列纲/],
    ["\u521D\u7A3F", /初稿|起草|逐字稿|撰写讲稿/],
    ["\u8BC4\u5BA1", /评审|审稿|审校|校对|审核初稿/]
  ].filter(([, re]) => re.test(goal)).sort(([, a], [, b]) => first ? Number(b.test(first)) - Number(a.test(first)) : 0).map(([name2]) => name2);
  if (!chain && (!stages2.length || !/(先|接着|然后|最后|再|一条龙|自动|分工|依次|按顺序|到|→|->|之后|并且|并制作|并生成)/.test(
    goal
  )))
    return;
  if (stages2.length === 1 && /(?:的|写|做|列|整理|制作|设计|生成|先出|拟)(?:一份)?(?:PPT|课件|文章|文稿|报告)?(?:选题|大纲|提纲|初稿)[。！!]*$/i.test(
    imperative
  ))
    return;
  if (/(?:只|先)(?:需要|想|做|写|出|生成|制作|列)(?:一份)?(?:PPT|课件|文章|报告)的?(?:大纲|提纲|选题)/i.test(
    goal
  ) && !/(?:再|然后|最后|并).*(?:做|写|制作|生成|交付)/.test(goal))
    return;
  const pages2 = goal.match(/([0-9]+|[一二两三四五六七八九十]+)\s*页/)?.[1];
  const digit = (s) => s.length === 1 ? "\u96F6\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D".indexOf(s.replace("\u4E24", "\u4E8C")) : s === "" ? 0 : -1;
  const number = (pages3, fallback) => !pages3 ? fallback : /^\d+$/.test(pages3) ? Number(pages3) : /^十[一二三四五六七八九]?$/.test(pages3) ? 10 + digit(pages3.slice(1)) : digit(pages3);
  return {
    kind,
    goal,
    stages: stages2,
    preview: /预览|等我|先看|确认后|先确认|只看|逐步确认|不写入|不保存|不交付|待确认|给我看|再确认|每步确认|先发我/.test(
      request
    ),
    pageCount: kind === "lesson" ? number(pages2, 5) : null,
    ...follow && { questions: number(follow[1], 10) },
    ...library && { library: true },
    ...market && { market: true }
  };
}
function canvasRequested(text) {
  const plain = text.replace(/[“「『《"][^”」』》"\n]*[”」』》"]/gu, "").replace(/\s+/gu, "");
  if (!plain.includes("\u753B\u5E03")) return false;
  if (/(?:不|别|禁止|无需|请勿|等我|待我|我自己|我来|自己再|稍后|以后|下次|暂缓|如果|确认后|批准后|同意后)[^，,。；;]{0,20}画布|画布[^，,。；;]{0,12}(?:暂不|先不|不写|不用|别动|之后|稍后|以后|下次|暂缓|等我|我自己|我来)|(?:仅|只)(?:要|在|发到|放在|给我)?(?:文字|文本|对话|聊天)|(?:等我|经我|待我|我先)(?:确认|同意|批准|审核)/u.test(
    plain
  ))
    return false;
  return /(?:放|写|存|另存|保存|交付|输出|提交|添加|同步|落|放置|放进|放入|写入|存入|放上)(?:到|至|进|在|入|上)?(?:当前|这个|本次|我的|指定的?)?(?:创作)?(?:工作台|项目)?(?:的?主)?画布|(?:^|[，,。；;]|并且?|直接|请|再|然后|稿|后|也)上画布|(?:在|到|往|向)(?:当前|这个|我的)?(?:创作)?(?:工作台|项目)?(?:的?主)?画布(?:上|里|中)?(?:写|生成|创作|制作|新建|创建|添加|保存|交付|输出|做)/u.test(
    plain
  );
}
function projectCandidate(raw) {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 2e3) return false;
  if (/^\s*(?:[>‘“「『\x60"]|(?:请)?(?:评价|点评|假设|比如|举例|复述|帮我评价|讨论))|先别|不要继续|不想生成/u.test(
    raw
  ))
    return false;
  const t = directiveText(raw).trim().replace(/^(?:小瓦[，,：:\s]*)?/, "");
  if (/(?:^|\s)\/[a-z]|(?:@|＠)(?!小小瓦)|^(?:打开|展开|帮我打开|交给工作台|切换|看看|查看|介绍|解释|教我|(?:请问|想问一下)?(?:如何|为什么|能不能|能否|是否|怎么|什么是|可否))|[?？]$|吗[。！!]*$|取消|停止|先别|别做|不执行|不启动|不要做|不要写|不需要写|别写|请勿|勿写|不做|不生成|暂停|无需生成|不要生成|不用写|不要调用|不需要调用|不用工作台|不要用工作台|不使用工作台|不委托|别调用|只讨论|只聊|举例说明|仅解释|翻译|模拟|发布到|转发|发给|上传|购买|付款|付费|删掉|删除|覆盖|替换原|运行脚本|测试脚本|自动化脚本|部署脚本|代码|程序|编程|[Pp]ython|[Ss]hell|[Jj]ava[Ss]cript|[Pp][Pp][Tt]|课件|出题|股票|行情|网页|HTML|互动看板|海报|新建机器人|创建机器人/.test(
    t
  ))
    return false;
  if (!/(?:继续|接着|做|写|创作|制作|生成|准备|产出|策划|输出|整理|编排|编导|拍|拆|给我|设计|规划|交付|拟|完成|改编)/.test(
    t
  ))
    return false;
  const film = /剧本|脚本|分镜|口播稿|台词|视频.{0,8}提示词|资产卡|拍摄清单|镜头表|旁白稿|短剧|微电影文案/.test(
    t
  );
  if (!film && /视频|图片|动画|音频/.test(t)) return false;
  return film || canvasRequested(t) || /(?:策划案|策划书|长文|宣传文案|演讲稿|培训手册|白皮书|公众号文章|调研报告|课程大纲)/.test(t) || /小小瓦|(?:画布|工作台).*(?:创作|稿|文|方案|计划)|(?:写|做|创作|生成|整理|策划|制作|输出).*(?:上画布|到画布|放在画布|放进画布)/s.test(
    t
  ) || /(?:再|然后|接着|分别|并|最后|分步|一条龙|→|\n\s*2[.、])/.test(
    t.replace(/^(?:(?:请|帮我|麻烦你?)[，,\s]*)*(?:接着|继续|然后|再)/u, "")
  ) && /方案|文案|文章|报告|策划|讲稿|手册|故事|笔记|清单|大纲|提纲|长文|文稿/.test(t);
}

// src/space-picker.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function MissingPicker({ fallback }) {
  (0, import_react2.useEffect)(() => {
    fallback();
  }, []);
  return null;
}
function SpacePicker({
  api: api2,
  sessionId,
  open,
  groupOwner,
  request,
  clear,
  renderFactorySlot
}) {
  const [state, set] = (0, import_react2.useState)(null);
  const [page, view] = (0, import_react2.useState)("");
  const [query, search] = (0, import_react2.useState)("");
  const [chosen, pick] = (0, import_react2.useState)("");
  const [error, fail] = (0, import_react2.useState)("");
  const [pending, wait] = (0, import_react2.useState)(false);
  const [native, setNative] = (0, import_react2.useState)(null);
  const [parent, setParent] = (0, import_react2.useState)("");
  const [folderFrom, setFolderFrom] = (0, import_react2.useState)(null);
  const busy = pending || !!native;
  const [folder, show] = (0, import_react2.useState)(null);
  const [resources, load] = (0, import_react2.useState)(null);
  const [options, edit] = (0, import_react2.useState)({});
  const [defaulted, makeDefault] = (0, import_react2.useState)(false);
  const ticket = (0, import_react2.useRef)(0);
  const call = (action2, data = {}) => api2(action2, { sessionId, ...data });
  const projects = state?.projects || [];
  const active = projects.find((p) => p.id === chosen);
  const revision2 = state?.binding.revision;
  const delegated = state?.binding.delegated === true;
  (0, import_react2.useEffect)(() => {
    if (revision2 === void 0) return;
    window.dispatchEvent(new CustomEvent("wtt-delegation", { detail: { sessionId, delegated } }));
  }, [sessionId, revision2, delegated]);
  const once = request?.type === "once";
  const close = () => {
    ticket.current++;
    setNative(null);
    view("");
    fail("");
    clear();
    wait(false);
  };
  (0, import_react2.useEffect)(() => {
    let live = true;
    function refresh(e) {
      if (e && e.detail !== sessionId) return;
      call("space.list", { initialize: !e }).then((r) => {
        if (live) set((old) => old && old.binding.revision > r.binding.revision ? old : r);
      }).catch((e2) => {
        if (live) fail(e2.message);
      });
    }
    refresh();
    window.addEventListener("wtt-space-refresh", refresh);
    window.addEventListener("wtt-space-bound", refresh);
    return () => {
      live = false;
      ticket.current++;
      window.removeEventListener("wtt-space-bound", refresh);
      window.removeEventListener("wtt-space-refresh", refresh);
    };
  }, [sessionId]);
  async function run(fn) {
    const id2 = ++ticket.current;
    wait(true);
    fail("");
    try {
      const value = await fn();
      if (id2 === ticket.current) return value;
    } catch (e) {
      if (id2 === ticket.current) fail(e.message);
    } finally {
      if (id2 === ticket.current) wait(false);
    }
  }
  async function save(data, action2 = "space.select") {
    const result = await run(() => call(action2, { revision: revision2, confirmed: true, ...data }));
    if (!result) return;
    set(result);
    window.dispatchEvent(new CustomEvent("wtt-space-refresh", { detail: sessionId }));
    close();
    if (once) open(taskPanel, request.task);
  }
  async function manage(project) {
    pick(project.id);
    view("manage");
    load(null);
    makeDefault(false);
    const [context, boards2] = await run(
      () => Promise.all([call("context"), call("canvases", { projectId: project.id })])
    ) || [];
    if (!context) return;
    const b = context.binding;
    const preset = project.id === state.projectId ? {
      canvasId: b.canvas?.canvasId ?? (b.spaceRevision ? "" : void 0),
      course: b.course,
      libraries: b.libraries
    } : project.preset;
    const validCourse = context.courses.find(
      (c) => c.id === preset.course?.id && c.epoch === preset.course?.epoch
    );
    const validCanvas = boards2.some((c) => c.id === preset.canvasId);
    const libraries = (preset.libraries || []).filter(
      (id2) => context.libraries.some((l) => l.id === id2 && l.enabled)
    );
    if (preset.course && !validCourse || preset.canvasId && !validCanvas || libraries.length !== (preset.libraries || []).length)
      fail("\u539F\u5173\u8054\u4E2D\u6709\u4E0D\u53EF\u7528\u7684\u8D44\u6E90\uFF0C\u8BF7\u6838\u5BF9\u540E\u518D\u4FDD\u5B58\u3002");
    const namedCanvas = request?.type === "canvas" ? boards2.filter((b2) => b2.title === request.name) : [];
    const namedCourse = request?.type === "course" ? context.courses.filter((c) => c.name === request.name) : [];
    edit({
      canvasId: namedCanvas.length === 1 ? namedCanvas[0].id : validCanvas ? preset.canvasId : preset.canvasId == null && boards2.length === 1 ? boards2[0].id : "",
      course: namedCourse.length === 1 ? namedCourse[0] : validCourse || null,
      libraries
    });
    load({ ...context, boards: boards2 });
  }
  function manual(from) {
    setFolderFrom(from);
    show(null);
    search("");
    browse(from.target === "create" ? parent : "");
  }
  function chooseDirectory() {
    if (busy) return;
    fail("");
    const from = { target: page, input: query, revision: revision2, id: ++ticket.current };
    if (!globalThis.dshDesktop || !renderFactorySlot) return manual(from);
    setNative(from);
  }
  function finish(from, path) {
    if (revision2 !== from.revision) {
      fail("\u5DE5\u4F5C\u533A\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
      return;
    }
    if (from.target === "create") {
      setParent(path);
      search(from.input);
      view("create");
    } else save({ path });
  }
  function settle(path, unavailable2 = false) {
    if (!native || ticket.current !== native.id) return;
    ticket.current++;
    setNative(null);
    if (unavailable2) manual(native);
    else if (path) finish(native, path);
  }
  const systemPicker = native && renderFactorySlot(
    "directory.browser.native",
    {
      open: true,
      busy: false,
      onPicked: (path) => settle(path),
      onCancel: () => settle(null),
      onError: () => settle(null, true)
    },
    { fallback: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MissingPicker, { fallback: () => settle(null, true) }) }
  );
  async function browse(path = "") {
    view("folder");
    const result = await run(async () => {
      const url = new URL("api/wtt-creation-workbench", document.baseURI);
      url.searchParams.set("directory", path);
      const r = await fetch(url, { mode: "same-origin", cache: "no-store" });
      const value = await r.json();
      if (!r.ok || !value.entries) throw Error("\u65E0\u6CD5\u8BFB\u53D6\u6B64\u6587\u4EF6\u5939");
      return value;
    });
    if (result) {
      show(result);
      search(result.path);
    }
  }
  function begin(mode2 = "list") {
    fail("");
    search("");
    setParent("");
    view(mode2);
    makeDefault(false);
    run(() => call("space.list")).then((r) => {
      if (r) set(r);
    });
  }
  (0, import_react2.useEffect)(() => {
    if (!request || !state) return;
    if (request.type === "locate") {
      run(async () => {
        const [job] = await call("jobs");
        if (!job) throw Error("\u5F53\u524D\u5BF9\u8BDD\u6CA1\u6709\u53EF\u4FDD\u5B58\u7684\u9884\u89C8");
        const detail = await call("job", { id: job.id });
        if (detail.target || !detail.draft || detail.phase !== "review")
          throw Error("\u8BF7\u5148\u751F\u6210\u4E00\u4EFD\u5C1A\u672A\u6307\u5B9A\u753B\u5E03\u7684\u9884\u89C8");
        const hits2 = projects.filter((p) => p.name === request.name);
        if (hits2.length !== 1) throw Error("\u8BF7\u624B\u52A8\u9009\u62E9\u5DE5\u4F5C\u533A\u540E\uFF0C\u5728\u4EFB\u52A1\u8BB0\u5F55\u4E2D\u6838\u5BF9\u753B\u5E03");
        const project = hits2[0], boards2 = await call("canvases", { projectId: project.id });
        const canvasId = project.preset.canvasId ?? (boards2.length === 1 ? boards2[0].id : null);
        if (!canvasId) throw Error("\u8BF7\u5728\u5DE5\u4F5C\u533A\u7BA1\u7406\u4E2D\u9009\u62E9\u753B\u5E03");
        await call("locate", {
          id: job.id,
          revision: detail.revision,
          confirmed: true,
          once: { projectId: project.id, canvasId }
        });
        open(taskPanel, { view: "history", jobId: job.id });
      }).finally(clear);
      return;
    }
    if (request.type === "create") {
      setParent("");
      view("create");
      search(request.name);
      return;
    }
    if (request.type === "default") {
      save({ projectId: state.fallback });
      return;
    }
    let hits = projects.filter((p) => p.name === request.name);
    if (!hits.length && request.name)
      hits = projects.filter((p) => p.name === request.name.replace(/(项目|工作区)$/, ""));
    if (hits.length === 1 && request.type === "switch") {
      save({ projectId: hits[0].id });
      return;
    }
    if (hits.length === 1 && request.type === "once") {
      manage(hits[0]);
      return;
    }
    if (["course", "canvas"].includes(request.type)) {
      const current = projects.find((p) => p.id === state.projectId);
      if (current) {
        manage(current);
        return;
      }
    }
    search(request.name || "");
    view("list");
  }, [request, !!state]);
  const patch = (part) => edit((o) => ({ ...o, ...part }));
  const fallback = projects.find((p) => p.id === state?.fallback);
  const label2 = state?.projectId ? state.name : "\u9009\u62E9\u9879\u76EE";
  const modes4 = {
    list: "\u9009\u62E9\u5DE5\u4F5C\u533A",
    create: "\u65B0\u5EFA\u5DE5\u4F5C\u533A",
    manage: active?.name || "\u7BA1\u7406\u5DE5\u4F5C\u533A",
    folder: "\u9009\u62E9\u672C\u5730\u6587\u4EF6\u5939",
    permission: "\u4EA4\u4ED8\u65B9\u5F0F"
  };
  const link = (title, fn, selected) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { size: "sm", variant: "ghost", disabled: busy, onClick: fn, "aria-pressed": selected, children: title });
  const mode = state?.binding.readOnly ? "\u4EC5\u9884\u89C8" : state?.binding.reviewTeam ? "\u4EA4\u4ED8\u524D\u786E\u8BA4" : groupOwner ? "\u7FA4\u4E3B\u7EDF\u7B79" : delegated ? "\u5168\u6743\u59D4\u6258" : "\u6309\u5DF2\u6709\u6388\u6743\u6267\u884C";
  const permission = (title, options2) => {
    const selected = title.startsWith(mode);
    return link(
      title,
      selected ? close : () => save({ readOnly: false, ...options2 }, "space.permission"),
      selected
    );
  };
  const boards = resources?.boards || [];
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-space-controls", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        import_dsh_client_ui_primitives2.Button,
        {
          size: "sm",
          variant: "ghost",
          "aria-label": "\u5DE5\u4F5C\u533A \xB7 " + label2,
          title: label2 + (state?.binding.canvas ? " / " + state.binding.canvas.title : ""),
          onClick: () => begin(),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "folder" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: label2 }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "down", size: 12 })
          ]
        }
      ),
      link(mode, () => begin("permission"))
    ] }),
    systemPicker,
    !page && error && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { role: "alert", children: error }),
    page && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      import_dsh_client_ui_primitives2.Modal,
      {
        open: true,
        title: modes4[page],
        className: "wt-modal wb-space-modal",
        closeLabel: "\u5173\u95ED",
        onClose: close,
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wt-form", children: [
          page === "list" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives2.Input,
              {
                autoFocus: true,
                "aria-label": "\u641C\u7D22\u5DE5\u4F5C\u533A",
                placeholder: "\u641C\u7D22\u5DE5\u4F5C\u533A",
                value: query,
                onChange: (e) => search(e.target.value)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-spaces", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "button",
                {
                  disabled: busy || !state || !!state?.fallback && !fallback,
                  onClick: () => save({ projectId: state.fallback }),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "folder" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
                      "\u9ED8\u8BA4\u5DE5\u4F5C\u533A",
                      fallback ? " \xB7 " + fallback.name : ""
                    ] }),
                    state?.projectId === state?.fallback ? "\u2713" : ""
                  ]
                }
              ),
              projects.some((p) => p.used) && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u5DE5\u4F5C\u533A \xB7 \u6700\u8FD1\u4F7F\u7528\u4F18\u5148" }),
              projects.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase())).map((p) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-space-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                  "button",
                  {
                    disabled: busy,
                    "aria-pressed": p.id === state.projectId,
                    onClick: () => once ? manage(p) : save({ projectId: p.id }),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "folder" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: projectLabel(projects, p) }),
                      p.id === state.projectId ? "\u2713" : ""
                    ]
                  }
                ),
                link("\u7BA1\u7406", () => manage(p))
              ] }, p.id)),
              query && !projects.some(
                (p) => p.name.toLowerCase().includes(query.trim().toLowerCase())
              ) && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u6CA1\u6709\u5339\u914D\u7684\u5DE5\u4F5C\u533A" })
            ] }),
            state && !state.root && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u65B0\u5EFA\u6216\u767B\u8BB0\u76EE\u5F55\u9700\u8981\u66F4\u65B0\u521B\u4F5C\u5DE5\u4F5C\u53F0\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-space-actions", children: [
              state?.root && link("\uFF0B \u65B0\u5EFA\u5DE5\u4F5C\u533A", () => {
                setParent("");
                view("create");
              }),
              state?.root && link("\u9009\u62E9\u672C\u5730\u6587\u4EF6\u5939", chooseDirectory),
              state?.fallback && link("\u6E05\u9664\u9ED8\u8BA4\u9009\u62E9", () => save({ projectId: "", makeDefault: true }))
            ] })
          ] }),
          page === "create" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives2.Input,
              {
                autoFocus: true,
                disabled: busy,
                "aria-label": "\u5DE5\u4F5C\u533A\u540D\u79F0",
                placeholder: "\u5DE5\u4F5C\u533A\u540D\u79F0",
                value: query,
                onChange: (e) => search(e.target.value)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
              "\u521B\u5EFA\u4E8E",
              " ",
              parent || projects.find((p) => p.id === state?.root)?.path || "\u5DE5\u4F5C\u53F0\u9ED8\u8BA4\u76EE\u5F55"
            ] }),
            state?.canChooseParent && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-space-actions", children: [
              link("\u66F4\u6539\u4F4D\u7F6E", chooseDirectory),
              parent && link("\u6062\u590D\u9ED8\u8BA4\u4F4D\u7F6E", () => setParent(""))
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives2.Button,
              {
                variant: "primary",
                disabled: busy || !query.trim(),
                onClick: () => save({ create: query.trim(), parent: parent || void 0 }),
                children: "\u521B\u5EFA\u5E76\u5207\u6362"
              }
            )
          ] }),
          page === "folder" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives2.Input,
              {
                disabled: busy,
                "aria-label": "\u6587\u4EF6\u5939\u8DEF\u5F84",
                value: query,
                onChange: (e) => search(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === "Enter") browse(query);
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-spaces", children: [
              folder?.crumbs.length > 1 && link("\u4E0A\u4E00\u7EA7", () => browse(folder.crumbs.at(-2).path)),
              folder?.entries.filter((d) => !d.hidden).map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { disabled: busy, onClick: () => browse(d.path), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "folder" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: d.name })
              ] }, d.path))
            ] }),
            folderFrom.target !== "create" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u5C06\u5728\u6240\u9009\u6587\u4EF6\u5939\u4E2D\u767B\u8BB0\u5DE5\u4F5C\u53F0\u9879\u76EE\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives2.Button,
              {
                variant: "primary",
                disabled: busy || !query.trim(),
                onClick: () => query === folder?.path ? finish(folderFrom, query) : browse(query),
                children: query !== folder?.path ? "\u6D4F\u89C8" : folderFrom.target === "create" ? "\u9009\u62E9\u6B64\u4F4D\u7F6E" : "\u4F7F\u7528\u6B64\u6587\u4EF6\u5939"
              }
            )
          ] }),
          page === "permission" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            groupOwner ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
              permission("\u7FA4\u4E3B\u7EDF\u7B79 \xB7 " + groupOwner + "\u6309\u5DF2\u6709\u6388\u6743\u4EA4\u4ED8"),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u65B0\u589E\u8D39\u7528\u3001\u5916\u53D1\u3001\u8986\u76D6\u5220\u9664\u548C\u6743\u9650\u53D8\u66F4\u4ECD\u9700\u786E\u8BA4\u3002" }),
              permission("\u4EA4\u4ED8\u524D\u786E\u8BA4 \xB7 \u6210\u54C1\u7531\u4F60\u628A\u5173", { reviewTeam: true })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u5F53\u524D\u5BF9\u8BDD\u7684\u6587\u7A3F\u3001\u8BFE\u4EF6\u548C\u51FA\u9898\u4EFB\u52A1" }),
              state?.canDelegate && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                permission("\u5168\u6743\u59D4\u6258 \xB7 \u5C0F\u74E6\u4EE3\u4F60\u51B3\u7B56\u3001\u5206\u5DE5\u548C\u9A8C\u6536", { delegated: true }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u4EC5\u672C\u5BF9\u8BDD\u751F\u6548\u3002\u65B0\u589E\u8D39\u7528\u3001\u5916\u53D1\u3001\u8986\u76D6\u5220\u9664\u548C\u6743\u9650\u53D8\u66F4\u4ECD\u9700\u786E\u8BA4\u3002" })
              ] }),
              permission("\u6309\u5DF2\u6709\u6388\u6743\u6267\u884C \xB7 \u591A\u6B65\u521B\u4F5C\u81EA\u52A8\u4EA4\u4ED8"),
              permission("\u4EA4\u4ED8\u524D\u786E\u8BA4 \xB7 \u591A\u6B65\u521B\u4F5C\u53EA\u786E\u8BA4\u4E00\u6B21", { reviewTeam: true })
            ] }),
            permission("\u4EC5\u9884\u89C8 \xB7 \u7981\u6B62\u4EA4\u4ED8", { readOnly: true })
          ] }),
          page === "manage" && resources && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: active?.path }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { children: [
              "\u521B\u4F5C\u753B\u5E03",
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "select",
                {
                  value: options.canvasId,
                  onChange: (e) => patch({ canvasId: e.target.value }),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "\u4EFB\u52A1\u65F6\u9009\u62E9" }),
                    boards.map((c) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: c.id, children: c.title }, c.id))
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { children: [
              "\u9898\u5E93\u9879\u76EE",
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "select",
                {
                  value: options.course?.id || "",
                  onChange: (e) => patch({
                    course: resources.courses.find((c) => c.id === e.target.value) || null
                  }),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "\u4EFB\u52A1\u65F6\u9009\u62E9" }),
                    resources.courses.map((c) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: c.id, children: c.name }, c.id))
                  ]
                }
              )
            ] }),
            !!resources.libraries.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("fieldset", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("legend", { children: "\u53EF\u9009\u77E5\u8BC6\u5E93 \xB7 \u4EC5\u5728\u673A\u5668\u4EBA\u6388\u6743\u5185\u4F7F\u7528" }),
              resources.libraries.map((l) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    type: "checkbox",
                    disabled: !l.enabled && !options.libraries.includes(l.id),
                    checked: options.libraries.includes(l.id),
                    onChange: (e) => patch({
                      libraries: e.target.checked ? [...options.libraries, l.id] : options.libraries.filter((i) => i !== l.id)
                    })
                  }
                ),
                l.name
              ] }, l.id))
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "wb-space-check", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "input",
                {
                  type: "checkbox",
                  checked: defaulted,
                  onChange: (e) => makeDefault(e.target.checked)
                }
              ),
              "\u8BBE\u4E3A\u9ED8\u8BA4\u5DE5\u4F5C\u533A"
            ] }),
            once && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives2.Button,
              {
                disabled: !options.canvasId || busy,
                onClick: () => {
                  open(taskPanel, {
                    ...request.task,
                    once: { projectId: chosen, canvasId: options.canvasId }
                  });
                  close();
                },
                children: "\u4EC5\u672C\u6B21\u4F7F\u7528"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives2.Button,
              {
                variant: "primary",
                disabled: busy,
                onClick: () => save({ projectId: chosen, options, makeDefault: defaulted }),
                children: once ? "\u5207\u6362\u5E76\u7EE7\u7EED" : "\u4FDD\u5B58\u5E76\u4F7F\u7528"
              }
            )
          ] }),
          pending && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { role: "status", children: "\u6B63\u5728\u8BFB\u53D6\u2026" }),
          error && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "alert", children: error }),
          page === "folder" && folderFrom.target === "create" ? link("\u8FD4\u56DE\u65B0\u5EFA\u5DE5\u4F5C\u533A", () => {
            fail("");
            search(folderFrom.input);
            view("create");
          }) : page !== "list" && page !== "permission" && link("\u8FD4\u56DE\u5DE5\u4F5C\u533A\u5217\u8868", () => begin())
        ] })
      }
    )
  ] });
}

// src/panes.jsx
var import_react17 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives10 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/task-pane.jsx
var import_react15 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives9 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/task-common.jsx
var import_react3 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives3 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime3 = require("react/jsx-runtime");
var periodOptions = [
  ["daily", "\u65E5\u7EBF"],
  ["weekly", "\u5468\u7EBF"]
];
var modelLabel = (m) => m?.model ? m.provider + " / " + m.model : "\u8BF7\u5148\u914D\u7F6E DSH \u6587\u672C\u6A21\u578B";
var labelFor = (items, key) => items.find((x) => x.id === key)?.name || "\u4E0D\u53EF\u7528";
var toggle = (list, key) => list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
var botArgs = (bot) => ({ botId: bot.id, botRevision: bot.revision });
function Btn({ children, primary = false, quiet = false, run, ...props }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    import_dsh_client_ui_primitives3.Button,
    {
      type: "button",
      size: "sm",
      variant: primary ? "primary" : quiet ? "ghost" : "outline",
      onClick: run,
      ...props,
      children
    }
  );
}
function Field({ label: label2, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "wb-field", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: label2 }),
    children
  ] });
}
function Select({ label: label2, value, on, items, empty, disabled = false }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: label2, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("select", { disabled, value: value ?? "", onChange: (e) => on(e.target.value), children: [
    empty && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: empty }),
    items.map(([key, title, unavailable2]) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: key, disabled: !!unavailable2, children: title }, key))
  ] }) });
}
function Toggle({ label: label2, on, value, disabled, lock }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-row", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
      label2,
      lock && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: " \xB7 \u56FA\u5B9A" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Switch, { label: label2, disabled: disabled || lock, checked: !!value, onChange: on })
  ] });
}
function Block({ title, children, action: action2 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "wb-block", children: [
    title && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { children: title }),
      action2
    ] }),
    children
  ] });
}
function ErrorText({ children }) {
  return children ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "alert", className: "wb-error", children }) : null;
}
function useLoad(key, fetcher) {
  const [state, setState] = (0, import_react3.useState)({});
  (0, import_react3.useEffect)(() => {
    if (!key) {
      setState({});
      return;
    }
    let live = true;
    Promise.resolve().then(fetcher).then((value) => {
      if (live) setState({ value, key });
    }).catch((e) => {
      if (live) setState({ key, error: e.message });
    });
    return () => {
      live = false;
    };
  }, [key]);
  return state.key === key ? state : {};
}
function Source({ source, jump, examJobId }) {
  if (!source) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-row", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("strong", { children: [
      source.title,
      " \xB7 V",
      source.number
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Btn, { quiet: true, run: () => jump("wtt-creation-workbench", { ...source, examJobId }), children: "\u5B9A\u4F4D\u539F\u7A3F" })
  ] });
}
function DataPreview({ value }) {
  if (!value) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-paper", children: [
    value.text,
    value.truncated && "\u2026"
  ] });
}
function Lookup({ items, workspace, bot, jump, perform, call }) {
  const [current, show] = (0, import_react3.useState)(null);
  if (!items) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Block, { title: "\u8D44\u6599\u68C0\u7D22 \xB7 " + items.length + " \u6761", children: [
    !items.length && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u6CA1\u6709\u627E\u5230\u5BF9\u5E94\u539F\u6587" }),
    items.map((r) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "wb-result", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: r.title }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: [r.library, r.heading, r.page && "\u7B2C " + r.page + " \u9875", r.first && "\u7B2C " + r.first + " \u884C"].filter(Boolean).join(" \xB7 ") }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: r.text }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Btn,
          {
            run: () => perform(async () => {
              const file = await call("preview", {
                ...botArgs(bot),
                lib: r.lib,
                path: r.path,
                hash: r.hash
              });
              show({ id: r.id, file });
            }),
            children: "\u67E5\u770B\u539F\u6587"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Btn,
          {
            quiet: true,
            run: () => jump("wtt-knowledge", { workspace, lib: r.lib, path: r.path, hash: r.hash }),
            children: "\u6253\u5F00\u8D44\u6599\u5E93"
          }
        )
      ] }),
      current?.id === r.id && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "wb-paper", children: current.file.source || current.file.text })
    ] }, r.id))
  ] });
}

// src/learning-panel.jsx
var import_react7 = __toESM(require("react"), 1);

// src/profile-tools.jsx
var import_react5 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives4 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/model-control.jsx
var import_react4 = __toESM(require("react"), 1);
var import_jsx_runtime4 = require("react/jsx-runtime");
var slot = "conversation.input.model";
var noop = () => () => {
};
var useDraftProjection = (_key, select) => select(void 0);
function ModelControl({ ctx, useMobile, useDocumentPortal, selection, choose: choose2, load }) {
  const Menu3 = (0, import_react4.useSyncExternalStore)(
    (fn) => ctx.slots.subscribe(slot, fn),
    () => ctx.slots.entriesOfSlot(slot)[0]?.component ?? null
  );
  (0, import_react4.useSyncExternalStore)(
    (fn) => ctx.locale.subscribe(fn),
    () => ctx.locale.getSnapshot()
  );
  const t = (0, import_react4.useMemo)(() => ctx.locale.bind("model"), [ctx]);
  const [catalog, setCatalog] = (0, import_react4.useState)(null), [error, setError] = (0, import_react4.useState)("");
  const reload = (0, import_react4.useCallback)(async () => {
    try {
      setCatalog(await load());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  (0, import_react4.useEffect)(() => {
    reload();
  }, [reload]);
  const current = selection?.model ? selection : null;
  const directory = (0, import_react4.useMemo)(() => {
    const groups = catalog?.groups ?? [];
    const snap = {
      current,
      routable: catalog ? !!groups.find((g) => g.id === current?.provider)?.models.some((m) => m.id === current?.model) : null,
      groups,
      failures: catalog?.failures ?? [],
      status: error ? "error" : catalog ? "ready" : "loading",
      error: error || null,
      pending: null
    };
    return { subscribe: noop, getSnapshot: () => snap };
  }, [current, catalog, error]);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "wb-actions wb-model-picker", children: [
    Menu3 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      Menu3,
      {
        available: true,
        locked: false,
        directory,
        useProjection: useDraftProjection,
        useMobile,
        useDocumentPortal,
        load: reload,
        select: async (value) => {
          choose2(value);
          return { ok: true };
        },
        t,
        resolveText: (x) => ctx.locale.resolveText(x),
        renderSlot: (_, __, opts) => opts?.fallback ?? null
      }
    ) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "select",
      {
        "aria-label": "\u56FA\u5B9A\u751F\u6210\u6A21\u578B",
        value: JSON.stringify([current?.provider, current?.model]),
        onChange: (event) => {
          const [provider, model] = JSON.parse(event.target.value);
          choose2({ provider, model });
        },
        children: [
          !directory.getSnapshot().routable && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { disabled: true, value: JSON.stringify([current?.provider, current?.model]), children: current?.model || "\u9009\u62E9\u751F\u6210\u6A21\u578B" }),
          catalog?.groups.flatMap(
            (g) => g.models.map((m) => {
              const value = JSON.stringify([g.id, m.id]);
              return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("option", { value, children: [
                g.id,
                " / ",
                m.name || m.id
              ] }, value);
            })
          )
        ]
      }
    ),
    current && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
      current.provider,
      " \xB7 \u5DF2\u56FA\u5B9A"
    ] }),
    current && catalog && !directory.getSnapshot().routable && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { role: "alert", children: "\u6307\u5B9A\u6A21\u578B\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9" }),
    error && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: error })
  ] });
}

// src/profile-tools.jsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var modes = [
  { value: "follow", label: "\u8DDF\u968F\u5C0F\u74E6" },
  { value: "fixed", label: "\u5355\u72EC\u8BBE\u7F6E" }
];
function Mode({ id: id2, label: label2, fixed, change, busy }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    import_dsh_client_ui_primitives4.SegmentedControl,
    {
      id: id2,
      label: label2,
      value: fixed ? "fixed" : "follow",
      options: modes,
      disabled: busy,
      onChange: (value) => change(value === "fixed")
    }
  );
}
function Generation({ bot, patch, data, ctx, call, busy, useMobile, useDocumentPortal }) {
  const id2 = (0, import_react5.useId)();
  const mode = bot.model ? "fixed" : "follow";
  const [last, remember] = (0, import_react5.useState)(bot.model);
  const { value, error } = useLoad("model:" + data.nonce, () => call("models"));
  const main = value?.default || data.defaultModel;
  const change = (fixed) => {
    if (bot.model?.model) remember(bot.model);
    patch({ model: fixed ? last || main || {} : null });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    Block,
    {
      title: "\u751F\u6210\u6A21\u578B",
      action: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Mode, { id: id2, label: "\u751F\u6210\u6A21\u578B\u6765\u6E90", fixed: !!bot.model, change, busy }),
      children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { role: "tabpanel", id: id2 + "-" + mode + "-panel", "aria-labelledby": id2 + "-" + mode, children: [
        bot.model ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          ModelControl,
          {
            ...{ ctx, useMobile, useDocumentPortal },
            selection: bot.model,
            load: () => call("models"),
            choose: (model) => patch({ model })
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: modelLabel(main) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(ErrorText, { children: error })
      ] })
    }
  );
}
function SkillPicker({ selected, defaults, change, call, busy, chief: chief2 = false }) {
  const id2 = (0, import_react5.useId)();
  const mode = selected != null ? "fixed" : "follow";
  const [query, search] = (0, import_react5.useState)("");
  const [last, remember] = (0, import_react5.useState)(selected);
  const [round, refresh] = (0, import_react5.useState)(1);
  const { value, error } = useLoad("skills:" + round, () => call("skills", { refresh: round > 1 }));
  const ids = selected ?? defaults;
  const items = value?.items || [];
  const term = query.toLowerCase().trim();
  const rows = items.filter(
    (s) => !term || [s.name, s.description, s.source].join(" ").toLowerCase().includes(term)
  );
  const fixed = selected != null;
  const act = chief2 ? null : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    Mode,
    {
      id: id2,
      label: "\u4F18\u5148\u6280\u80FD\u6765\u6E90",
      fixed,
      busy,
      change: (on) => {
        if (fixed) remember(selected);
        change(on ? last || defaults : null);
      }
    }
  );
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Block, { title: "\u4F18\u5148\u6280\u80FD", action: act, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "div",
    {
      className: "wb-stack",
      ...!chief2 && {
        role: "tabpanel",
        id: id2 + "-" + mode + "-panel",
        "aria-labelledby": id2 + "-" + mode
      },
      children: [
        ids.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "wb-actions", children: ids.map((id3) => {
          const skill = items.find((x) => x.id === id3);
          const name2 = skill?.name || id3.split(":").at(-1);
          const label2 = name2 + (value && !skill ? " \xB7 \u4E0D\u53EF\u7528" : "");
          return fixed ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            "button",
            {
              type: "button",
              className: "wb-skill-tag",
              disabled: busy,
              "aria-label": "\u79FB\u9664\u4F18\u5148\u6280\u80FD " + name2,
              onClick: () => change(toggle(ids, id3)),
              children: [
                label2,
                " \xD7"
              ]
            },
            id3
          ) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "wb-skill-tag", children: label2 }, id3);
        }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: "\u6240\u6709\u6280\u80FD\u5747\u53EF\u5339\u914D\uFF0C\u4F18\u5148\u4F7F\u7528\u9009\u4E2D\u7684\u6280\u80FD\u3002\u76F8\u5173\u6307\u4EE4\u4F1A\u968F\u8BF7\u6C42\u53D1\u9001\u7ED9\u6A21\u578B\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(ErrorText, { children: error || value?.issues?.join("\u3001") }),
        fixed && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("details", { className: "wb-skill-picker", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("summary", { children: [
            "\u9009\u62E9\u672C\u673A\u6280\u80FD \xB7 ",
            ids.length,
            "/12"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "wb-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              import_dsh_client_ui_primitives3.Input,
              {
                type: "search",
                "aria-label": "\u641C\u7D22\u672C\u673A\u6280\u80FD",
                placeholder: "\u540D\u79F0\u3001\u7528\u9014\u6216\u6765\u6E90",
                value: query,
                onChange: (e) => search(e.target.value)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { quiet: true, run: () => refresh(round + 1), children: "\u91CD\u65B0\u626B\u63CF" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "wb-skill-list", children: [
            rows.map((s) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "input",
                {
                  type: "checkbox",
                  "aria-label": s.name + " \xB7 " + s.source,
                  checked: ids.includes(s.id),
                  disabled: busy || ids.length >= 12 && !ids.includes(s.id),
                  onChange: () => change(toggle(ids, s.id))
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
                s.name,
                " ",
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: s.source }),
                s.description && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { className: "wb-ellip", title: s.description, children: s.description })
              ] })
            ] }, s.id)),
            !rows.length && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: !value && !error ? "\u6B63\u5728\u8BFB\u53D6\u2026" : term ? "\u6CA1\u6709\u5339\u914D\u7684\u6280\u80FD" : "\u672A\u53D1\u73B0\u672C\u673A\u6280\u80FD" })
          ] })
        ] })
      ]
    }
  ) });
}
function DeleteProfile({ bot, busy, remove }) {
  const [confirm, ask2] = (0, import_react5.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "wb-actions", children: confirm ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
      "\u5220\u9664\u300C",
      bot.name,
      "\u300D\uFF1F\u5BF9\u8BDD\u548C\u8BB0\u5FC6\u4FDD\u7559\uFF0C\u53EF\u5728\u300C\u5DF2\u5220\u9664\u300D\u6062\u590D\u3002"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { quiet: true, disabled: busy, run: () => ask2(false), children: "\u53D6\u6D88" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { className: "wb-delete", disabled: busy, run: remove, children: "\u786E\u8BA4\u5220\u9664" })
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { quiet: true, className: "wb-delete", disabled: busy, run: () => ask2(true), children: "\u5220\u9664\u673A\u5668\u4EBA" }) });
}

// src/memory-card.jsx
var import_react6 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives5 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime6 = require("react/jsx-runtime");
function date(time) {
  return new Date(time).toLocaleString("zh-CN", { hour12: false });
}
function MemoryCard({ call, event, used, group, refresh }) {
  const [open, setOpen] = (0, import_react6.useState)(false);
  const [draft, setDraft] = (0, import_react6.useState)(null);
  const [view, show] = (0, import_react6.useState)(null);
  const [error, fail] = (0, import_react6.useState)("");
  const [busy, lock] = (0, import_react6.useState)(false);
  const [receipt, replace] = (0, import_react6.useState)(null);
  const current = receipt || event;
  const suggest = current?.state === "suggest";
  const label2 = group ? "\u7FA4\u8BB0\u5FC6" : "\u673A\u5668\u4EBA\u8BB0\u5FC6";
  const list = () => call("memory", { op: "list" });
  (0, import_react6.useEffect)(() => {
    if (!open) return;
    let live = true;
    list().then(
      (v) => {
        if (live) show(v);
      },
      (e) => {
        if (live) fail(e.message);
      }
    );
    return () => {
      live = false;
    };
  }, [open, call]);
  async function change(op, extra = {}) {
    if (busy) return;
    lock(true);
    fail("");
    try {
      const result = await call("memory", {
        op,
        source: current?.source,
        confirmed: true,
        ...extra
      });
      if (!Array.isArray(result)) replace(result);
      setDraft(null);
      if (open) show(await list());
      refresh?.();
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  if (current?.state === "skip") return null;
  const undo = current?.refs?.some((r) => r.kind === "added" || r.kind === "edited");
  const items = (view?.items || []).filter(
    (n) => !used || used.some(
      (u) => u.scope === (group ? "group" : "bot") && n.id === u.id && n.updated === u.updated
    )
  );
  const close = () => {
    setOpen(false);
    show(null);
    setDraft(null);
    fail("");
  };
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "wt-memory", "data-receipt": current?.state, children: [
    current && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { role: "status", children: [
      current.text,
      " \xB7 ",
      current.label
    ] }),
    current?.disabled && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: "\u81EA\u52A8\u8BFB\u53D6\u5DF2\u5173\u95ED" }),
    suggest && current.items.map((body, i) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: body }, i)),
    suggest && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        import_dsh_client_ui_primitives5.Button,
        {
          size: "sm",
          disabled: busy,
          onClick: () => {
            setDraft({ op: "accept", items: current.items });
            setOpen(true);
          },
          children: "\u6838\u5BF9\u5E76\u4FDD\u5B58"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives5.Button, { size: "sm", variant: "outline", disabled: busy, onClick: () => change("dismiss"), children: "\u5FFD\u7565" })
    ] }),
    !suggest && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives5.Button, { size: "sm", variant: "outline", onClick: () => setOpen(true), children: used ? "\u672C\u8F6E\u8BB0\u5FC6" : current ? "\u67E5\u770B\u8BB0\u5FC6" : label2 }),
    undo && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      import_dsh_client_ui_primitives5.Button,
      {
        size: "sm",
        variant: "outline",
        onClick: () => {
          setDraft({ op: "undo" });
          setOpen(true);
        },
        children: "\u64A4\u9500\u672C\u6B21"
      }
    ),
    !open && error && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { role: "alert", children: error }),
    open && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      import_dsh_client_ui_primitives5.Modal,
      {
        open: true,
        title: used ? "\u672C\u8F6E\u91C7\u7528\u7684" + label2 : label2,
        className: "wt-modal wt-approval",
        closeLabel: "\u5173\u95ED",
        onClose: close,
        children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "wt-form", children: [
          error && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { role: "alert", children: error }),
          !view && !error && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { role: "status", children: "\u8BFB\u53D6\u4E2D\u2026" }),
          view && draft && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "wt-memory-edit", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("strong", { children: {
              undo: "\u64A4\u9500\u8FD9\u6B21\u65B0\u589E\u6216\u4FEE\u6539\uFF1F",
              edit: "\u7F16\u8F91\u8BB0\u5FC6",
              forget: "\u5FD8\u8BB0\u8FD9\u6761\u8BB0\u5FC6\uFF1F",
              accept: "\u6838\u5BF9\u8BB0\u5FC6"
            }[draft.op] }),
            draft.op === "forget" && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { children: draft.body }),
            draft.op === "undo" && items.filter(
              (n) => current.refs.some(
                (r) => r.kind !== "existing" && r.id === n.id && r.updated === n.updated
              )
            ).map((n) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { children: n.body }, n.id)),
            draft.items?.map((v, i) => {
              const prior = current?.conflicts?.[i];
              return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { children: [
                prior && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
                  "\u5C06\u66FF\u6362\u3000",
                  items.find((n) => n.id === prior.id)?.body || "\u539F\u8BB0\u5F55\u5DF2\u66F4\u6539"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  "textarea",
                  {
                    "aria-label": "\u8BB0\u5FC6\u5185\u5BB9 " + (i + 1),
                    maxLength: 1200,
                    rows: 3,
                    value: v,
                    onChange: (e) => setDraft({
                      ...draft,
                      items: draft.items.map((s, j) => j === i ? e.target.value : s)
                    })
                  }
                )
              ] }, i);
            }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "wt-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives5.Button, { disabled: busy, variant: "outline", onClick: () => setDraft(null), children: "\u53D6\u6D88" }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                import_dsh_client_ui_primitives5.Button,
                {
                  disabled: busy || draft.items?.some((v) => !v.trim()),
                  onClick: () => change(draft.op, {
                    id: draft.id,
                    updated: draft.updated,
                    items: draft.items,
                    body: draft.items?.[0]
                  }),
                  children: draft.op === "forget" ? "\u786E\u8BA4\u5FD8\u8BB0" : draft.op === "undo" ? "\u786E\u8BA4\u64A4\u9500" : "\u786E\u8BA4\u4FDD\u5B58"
                }
              )
            ] })
          ] }),
          view && !draft && !items.length && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { children: used ? "\u8BB0\u5F55\u5DF2\u66F4\u65B0\u6216\u5DF2\u5FD8\u8BB0" : "\u6682\u65E0\u8BB0\u5FC6" }),
          view && !draft && items.map((n) => {
            const origin = view.events.find((e) => e.id === n.id && e.kind === "added");
            return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "wt-note", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: n.body }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
                origin ? "\u6765\u81EA\u5BF9\u8BDD \xB7 " + date(origin.created || origin.updated) : "\u673A\u5668\u4EBA\u8BBE\u7F6E",
                n.kind === "edited" ? "\u5DF2\u7F16\u8F91 \xB7 " + date(n.updated) : ""
              ] }),
              !used && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "wt-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  import_dsh_client_ui_primitives5.Button,
                  {
                    size: "sm",
                    variant: "outline",
                    onClick: () => setDraft({ ...n, op: "edit", items: [n.body] }),
                    children: "\u7F16\u8F91"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  import_dsh_client_ui_primitives5.Button,
                  {
                    size: "sm",
                    variant: "outline",
                    onClick: () => setDraft({ ...n, op: "forget" }),
                    children: "\u5FD8\u8BB0"
                  }
                )
              ] })
            ] }, n.id);
          }),
          view && !draft && !used && view.events.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("summary", { children: "\u53D8\u66F4\u8BB0\u5F55" }),
            view.events.map((e) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("p", { children: [
              date(e.updated),
              " \xB7",
              " ",
              { added: "\u65B0\u589E", edited: "\u4FEE\u6539", forgotten: "\u5FD8\u8BB0" }[e.kind],
              " #",
              e.id
            ] }, e.id + ":" + e.updated))
          ] })
        ] })
      }
    )
  ] });
}

// src/learning-panel.jsx
var import_jsx_runtime7 = require("react/jsx-runtime");
var date2 = (time) => new Date(time).toLocaleString("zh-CN", { hour12: false });
var kinds = { writer: "\u5185\u5BB9\u521B\u4F5C", lesson: "\u8BFE\u4EF6", exam: "\u9898\u5E93", project: "\u5DE5\u4F5C\u53F0" };
function LearningPanel({ ctx, useMobile, useDocumentPortal, call, perform, busy, data }) {
  const [view, show] = (0, import_react7.useState)(null);
  const [draft, set] = (0, import_react7.useState)(null);
  const [error, fail] = (0, import_react7.useState)("");
  const [message, tell] = (0, import_react7.useState)("");
  const team = (0, import_react7.useCallback)((op, p) => call("team." + op, p), [call]);
  const refresh = (0, import_react7.useCallback)(
    () => call("learning", { op: "status" }).then(
      (v) => {
        show(v);
        fail("");
      },
      (e) => fail(e.message)
    ),
    [call]
  );
  (0, import_react7.useEffect)(() => {
    refresh();
  }, [refresh]);
  (0, import_react7.useEffect)(() => {
    if (!view?.running) return;
    const timer = setTimeout(refresh, 2e3);
    return () => clearTimeout(timer);
  }, [view, refresh]);
  const run = (op, extra = {}) => perform(async () => {
    tell("");
    try {
      const v = await call("learning", { op, confirmed: true, ...extra });
      show(v);
      set(null);
      fail("");
      tell(
        op === "save" ? "\u5DF2\u4FDD\u5B58\u5B66\u4E60\u8BBE\u7F6E" : v.reports[0]?.error ? "\u90E8\u5206\u5B8C\u6210\uFF0C\u5DF2\u5904\u7406 " + (v.reports[0].count - v.reports[0].pending) + " \u6761" : "\u590D\u76D8\u5B8C\u6210"
      );
    } catch (e) {
      await refresh();
      if (op !== "review" || !e.message?.includes("\u590D\u76D8\u672A\u5B8C\u6210")) fail(e.message);
    }
  });
  const cfg = draft || view?.config;
  if (!view) return error ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(ErrorText, { children: error }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { children: "\u6B63\u5728\u8BFB\u53D6\u5B66\u4E60\u8BB0\u5F55\u2026" });
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "wb-learning", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      Block,
      {
        title: "\u8BB0\u5FC6\u4E0E\u5B66\u4E60",
        action: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MemoryCard, { call: team, group: view.group, refresh }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "input",
              {
                type: "checkbox",
                checked: cfg.on,
                disabled: busy,
                onChange: (e) => set({ ...cfg, on: e.target.checked })
              }
            ),
            " ",
            "\u672C\u5DE5\u4F5C\u533A\u81EA\u52A8\u5B66\u4E60"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: cfg.on ? "\u6BCF\u5929 03:00 \u7A7A\u95F2\u65F6\u590D\u76D8\uFF0C\u9519\u8FC7\u540E\u8865\u8DD1\u3002\u672C\u4EBA\u6D88\u606F\u4E0E\u76F8\u5173\u8BB0\u5FC6\u4F1A\u63D0\u4EA4\u7ED9\u6240\u9009\u6A21\u578B\uFF0C\u4EA7\u751F\u6A21\u578B\u7528\u91CF\u3002\u9AD8\u7F6E\u4FE1\u5EA6\u65B0\u589E\u81EA\u52A8\u4FDD\u5B58\uFF0C\u51B2\u7A81\u5148\u6838\u5BF9\u3002" : "\u5173\u95ED\u4F1A\u6E05\u7A7A\u672C\u5DE5\u4F5C\u533A\u5F85\u590D\u76D8\u6D88\u606F\uFF0C\u4FDD\u7559\u5DF2\u4FDD\u5B58\u8BB0\u5FC6\u3002\u4ECD\u53EF\u660E\u786E\u8981\u6C42\u8BB0\u4F4F\u3002" }),
          cfg.on && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Generation,
            {
              ...{ ctx, useMobile, useDocumentPortal, data, call, busy },
              bot: cfg,
              patch: (p) => set({ ...cfg, ...p })
            }
          ),
          draft && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "wb-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { primary: true, disabled: busy, run: () => run("save", draft), children: "\u4FDD\u5B58\u8BBE\u7F6E" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { disabled: busy, run: () => set(null), children: "\u53D6\u6D88" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(ErrorText, { children: error }),
          message && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { role: "status", children: message })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      Block,
      {
        title: "\u672C\u4F1A\u8BDD \xB7 \u5F85\u590D\u76D8 " + view.queued + " \u6761",
        action: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          Btn,
          {
            disabled: busy || !!draft || !cfg.on || view.running || !view.queued,
            run: () => run("review"),
            children: view.running || busy && !draft ? "\u590D\u76D8\u4E2D" : view.queued && view.retryAt ? "\u91CD\u8BD5\u5F85\u5904\u7406\u9879" : "\u7ACB\u5373\u590D\u76D8"
          }
        ),
        children: [
          view.queued > 0 && !!view.retryAt && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
            "\u4E0B\u6B21\u7A7A\u95F2\u91CD\u8BD5 \xB7 ",
            date2(view.retryAt)
          ] }),
          !view.reports.length && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: "\u6682\u65E0\u590D\u76D8\u8BB0\u5F55" }),
          view.reports.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("article", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
              date2(r.created),
              " \xB7 ",
              r.count,
              " \u6761\u6D88\u606F"
            ] }),
            r.error && (!r.code ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: "\u65E7\u7248\u590D\u76D8\u672A\u5B8C\u6210\uFF0C\u672A\u8BB0\u5F55\u5177\u4F53\u539F\u56E0" }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(ErrorText, { children: r.error }),
              r.issues?.map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { children: [
                "\u7B2C ",
                item.index + 1,
                " \u6761 \xB7 ",
                date2(item.created),
                " \xB7 ",
                item.reason
              ] }, item.index))
            ] })),
            !r.error && !r.events.length && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: "\u6CA1\u6709\u65B0\u589E\u8BB0\u5FC6" }),
            r.events.map(({ topic, event, body }) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: topic }),
              body && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: body }),
              event.text && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                MemoryCard,
                {
                  call: team,
                  group: view.group,
                  event,
                  refresh
                },
                event.source + event.state
              )
            ] }, event.source))
          ] }, r.created + "-" + i))
        ]
      }
    ),
    view.work.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Block, { title: "\u672C\u4F1A\u8BDD \xB7 \u4EA4\u4ED8\u65E5\u5FD7", children: view.work.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
      date2(r.created),
      " \xB7 ",
      kinds[r.kind] || "\u4EFB\u52A1",
      "\u5DF2\u4EA4\u4ED8"
    ] }, i)) })
  ] });
}

// src/profiles-view.jsx
var import_react9 = __toESM(require("react"), 1);

// src/profiles.mjs
var templates = [
  { id: "lecture-blue@1", name: "\u6559\u5B66\u84DD \xB7 \u7B2C 1 \u7248" },
  { id: "workshop-jade@1", name: "\u7814\u8BA8\u7EFF \xB7 \u7B2C 1 \u7248" }
];
var roles = {
  lesson: ["\u8BFE\u4EF6\u8BBE\u8BA1\u5E08", "\u6839\u636E\u9009\u5B9A\u8D44\u6599\u7F16\u6392\u8BFE\u7A0B\uFF0C\u6309\u9875\u6807\u660E\u6750\u6599\u4F9D\u636E\uFF0C\u4F7F\u7528\u53EF\u7F16\u8F91\u7248\u5F0F\u3002"],
  exam: ["\u547D\u9898\u52A9\u624B", "\u6839\u636E\u91C7\u7528\u7684\u8BFE\u4EF6\u7248\u672C\u8BBE\u8BA1\u6709\u539F\u6587\u4F9D\u636E\u7684\u7EC3\u4E60\uFF0C\u9010\u9898\u6838\u5BF9\u7B54\u6848\u548C\u89E3\u6790\u3002"],
  writer: ["\u521B\u4F5C\u52A9\u624B", "\u7ED3\u5408\u6307\u5B9A\u8D44\u6599\u521B\u4F5C\u6587\u7AE0\u3001\u8BB2\u7A3F\u6216\u5176\u4ED6\u6587\u672C\uFF0C\u4FDD\u7559\u53EF\u6838\u67E5\u7684\u51FA\u5904\u3002"],
  analyst: ["\u770B\u76D8\u52A9\u624B", "\u53EA\u8BFB\u672C\u673A\u5DF2\u5F52\u6863\u884C\u60C5\uFF0C\u6309\u9009\u5B9A\u8BC1\u5238\u548C\u5468\u671F\u5C55\u793A\u6570\u636E\u3002"],
  reader: ["\u8D44\u6599\u52A9\u624B", "\u4EC5\u4ECE\u5DF2\u7ED1\u5B9A\u7684\u8D44\u6599\u5E93\u68C0\u7D22\u5E76\u5217\u51FA\u53EF\u6838\u9A8C\u7684\u539F\u6587\u3002"]
};
var templatesForBots = { custom: ["\u7A7A\u767D\u521B\u5EFA", ""], ...roles };
var avatars = {
  custom: "\u673A\u5668\u4EBA",
  initial: "\u540D\u5B57\u9996\u5B57",
  lesson: "\u8BB2\u53F0",
  exam: "\u8BD5\u9898",
  writer: "\u6587\u7B14",
  analyst: "\u56FE\u8868",
  reader: "\u4E66\u672C"
};
var rights = {
  source: ["\u8BFB\u53D6\u6307\u5B9A\u753B\u5E03\u5361\u7247", ["lesson", "writer", "exam", "custom"]],
  library: ["\u68C0\u7D22\u7ED1\u5B9A\u8D44\u6599\u5E93", ["lesson", "writer", "reader", "custom"]],
  memory: ["\u81EA\u52A8\u8BFB\u53D6\u8BB0\u5FC6", ["lesson", "writer", "custom", "analyst", "reader", "exam"]],
  write: ["\u786E\u8BA4\u540E\u5199\u5165\u753B\u5E03", ["lesson", "writer"]],
  delegate: ["\u59D4\u6258\u547D\u9898\u52A9\u624B", ["lesson", "custom"]],
  receive: ["\u63A5\u6536\u8BFE\u4EF6\u59D4\u6258", ["exam", "custom"]],
  publish: ["\u786E\u8BA4\u540E\u5165\u9898\u5E93", ["exam", "custom"]],
  quote: ["\u8BFB\u53D6\u6307\u5B9A\u884C\u60C5", ["analyst", "lesson", "writer", "custom"]],
  writeText: ["\u521B\u4F5C\u6587\u672C", ["custom"]],
  writeDeck: ["\u5236\u4F5C\u8BFE\u4EF6", ["custom"]]
};
var modes2 = { optional: "\u53EF\u5F15\u7528", search: "\u5FC5\u987B\u68C0\u7D22", cite: "\u5FC5\u987B\u5F15\u7528" };
var switches = {
  inherit: "\u6CBF\u7528",
  on: "\u9ED8\u8BA4\u5F00\u542F",
  off: "\u9ED8\u8BA4\u5173\u95ED",
  require: "\u5F3A\u5236\u5F00\u542F",
  forbid: "\u5F3A\u5236\u5173\u95ED"
};
var memoryScopes = { personal: "\u4E2A\u4EBA\u8BB0\u5FC6", project: "\u9879\u76EE\u8BB0\u5FC6", bot: "\u672C\u673A\u5668\u4EBA\u8BB0\u5FC6" };
function baseProfile(kind, id2 = kind === "custom" ? null : kind) {
  if (!Object.hasOwn(templatesForBots, kind)) throw Error("\u8BF7\u9009\u62E9\u53EF\u7528\u7684\u673A\u5668\u4EBA\u7C7B\u578B");
  const [name2, mission] = templatesForBots[kind];
  return {
    id: id2,
    kind,
    name: kind === "custom" ? "" : name2,
    mission,
    avatar: kind,
    enabled: true,
    revision: 0,
    model: null,
    skills: null,
    libraries: [],
    rights: kind === "custom" ? [] : Object.entries(rights).filter(
      ([key, [, types]]) => types.includes(kind) && (key !== "quote" || kind === "analyst") && (key !== "memory" || ["lesson", "writer"].includes(kind))
    ).map(([key]) => key),
    memory: ["bot"],
    template: templates[0].id,
    fixedTemplate: true,
    period: "daily",
    fixedPeriod: false,
    cite: kind === "reader" ? "require" : "inherit",
    notes: "on",
    singleOnly: "on"
  };
}
function validateSkills(value) {
  if (!Array.isArray(value) || value.length > 12 || new Set(value).size !== value.length || value.some(
    (id2) => typeof id2 !== "string" || !/^(?:codex|claude|dsh:[a-f0-9]{16}):[\p{L}\p{N}_-][\p{L}\p{N}_.-]{0,127}$/u.test(id2)
  ))
    throw Error("\u8BF7\u9009\u62E9\u672C\u673A\u53EF\u7528\u6280\u80FD\uFF0C\u6700\u591A 12 \u4E2A\u4E14\u4E0D\u80FD\u91CD\u590D");
  return value;
}
function validateProfile(p) {
  const baseline = baseProfile(p.kind);
  if (typeof p.name !== "string" || !p.name.trim() || p.name.length > 36)
    throw Error("\u8BF7\u586B\u5199 1 \u81F3 36 \u5B57\u7684\u673A\u5668\u4EBA\u540D\u79F0");
  if (typeof p.mission !== "string" || !p.mission.trim() || p.mission.length > 1200)
    throw Error("\u804C\u8D23\u987B\u4E3A 1 \u81F3 1200 \u5B57");
  for (const key of ["enabled", "fixedTemplate", "fixedPeriod"])
    if (typeof p[key] !== "boolean") throw Error("\u5F00\u5173\u65E0\u6548");
  for (const key of ["cite", "notes", "singleOnly"])
    if (!Object.hasOwn(switches, p[key])) throw Error("\u9009\u9879\u6A21\u5F0F\u65E0\u6548");
  if (!templates.some((t) => t.id === p.template) || !["daily", "weekly"].includes(p.period))
    throw Error("\u6A21\u677F\u7248\u672C\u6216\u884C\u60C5\u5468\u671F\u4E0D\u53EF\u7528");
  if (p.avatar !== void 0 && (typeof p.avatar !== "string" || !Object.hasOwn(avatars, p.avatar)))
    throw Error("\u8BF7\u9009\u62E9\u53EF\u7528\u7684\u5934\u50CF");
  if (!Array.isArray(p.rights) || p.rights.some(
    (k) => typeof k !== "string" || !Object.hasOwn(rights, k) || !rights[k][1].includes(p.kind)
  ))
    throw Error("\u5B58\u5728\u8D85\u51FA\u804C\u8D23\u8303\u56F4\u7684\u6743\u9650");
  if (p.kind === "custom") {
    if (p.rights.includes("publish") && !p.rights.includes("source"))
      throw Error("\u547D\u9898\u9700\u8981\u8BFB\u53D6\u6307\u5B9A\u753B\u5E03\u5361\u7247");
    if (p.rights.includes("delegate") && !p.rights.includes("writeDeck"))
      throw Error("\u59D4\u6258\u547D\u9898\u9700\u8981\u5236\u4F5C\u8BFE\u4EF6\u6743\u9650");
    if (p.rights.includes("receive") && !p.rights.includes("publish"))
      throw Error("\u63A5\u6536\u8BFE\u4EF6\u59D4\u6258\u9700\u8981\u547D\u9898\u6743\u9650");
  }
  if (!Array.isArray(p.memory) || p.memory.some((k) => !Object.hasOwn(memoryScopes, k)))
    throw Error("\u8BB0\u5FC6\u8303\u56F4\u65E0\u6548");
  if (!Array.isArray(p.libraries) || p.libraries.length > 12 || new Set(p.libraries.map((l) => l.id)).size !== p.libraries.length)
    throw Error("\u8D44\u6599\u5E93\u4E0D\u80FD\u91CD\u590D\uFF0C\u6700\u591A\u7ED1\u5B9A 12 \u4E2A");
  const libraries = p.libraries.map(({ id: id2, mode }) => {
    if (!Number.isSafeInteger(id2) || id2 <= 0 || !Object.hasOwn(modes2, mode))
      throw Error("\u8D44\u6599\u5E93\u6216\u7ED1\u5B9A\u65B9\u5F0F\u65E0\u6548");
    return { id: id2, mode };
  });
  if (libraries.length && !p.rights.includes("library"))
    throw Error("\u672A\u5141\u8BB8\u68C0\u7D22\u8D44\u6599\u5E93\uFF0C\u8BF7\u89E3\u9664\u7ED1\u5B9A\u6216\u5F00\u542F\u6743\u9650");
  if (libraries.some((l) => l.mode === "cite") && p.cite === "forbid")
    throw Error("\u8D44\u6599\u5E93\u8981\u6C42\u5F15\u7528\uFF0C\u4E0D\u80FD\u5F3A\u5236\u5173\u95ED\u5F15\u7528");
  if (p.model && ![p.model.provider, p.model.model].every(
    (x) => typeof x === "string" && x.trim() && x.length <= 200
  ))
    throw Error("\u6240\u9009\u6A21\u578B\u65E0\u6548");
  const profile = Object.fromEntries(Object.keys(baseline).map((k) => [k, p[k]]));
  return {
    ...profile,
    name: p.name.trim(),
    avatar: p.avatar ?? baseline.avatar,
    mission: p.mission.trim(),
    libraries,
    rights: [...new Set(p.rights)],
    memory: [...new Set(p.memory)],
    skills: p.skills == null ? null : validateSkills(p.skills),
    model: p.model ? {
      provider: p.model.provider,
      model: p.model.model,
      ...typeof p.model.reasoningEffort === "string" && p.model.reasoningEffort.length <= 64 && p.model.reasoningEffort ? { reasoningEffort: p.model.reasoningEffort } : {}
    } : null
  };
}
var capabilities = {
  writer: "writeText",
  lesson: "writeDeck",
  exam: "publish",
  analyst: "quote",
  reader: "library"
};
var actionNames = {
  writer: "\u521B\u4F5C\u6587\u672C",
  lesson: "\u5236\u4F5C\u8BFE\u4EF6",
  exam: "\u4ECE\u539F\u7A3F\u51FA\u9898",
  analyst: "\u67E5\u770B\u884C\u60C5",
  reader: "\u68C0\u7D22\u8D44\u6599"
};
function taskKinds(profile) {
  if (!profile || profile.kind === "chief") return [];
  if (profile.kind !== "custom") return [profile.kind];
  return Object.keys(capabilities).filter((kind) => profile.rights.includes(capabilities[kind]));
}
function forTask(profile, kind = profile.kind) {
  if (!taskKinds(profile).includes(kind)) throw Error("\u673A\u5668\u4EBA\u672A\u83B7\u51C6\u6267\u884C\u6B64\u7C7B\u4EFB\u52A1");
  if (profile.kind !== "custom") return profile;
  const writes = kind === "writer" || kind === "lesson";
  return { ...profile, kind, rights: writes ? [...profile.rights, "write"] : profile.rights };
}
function examScope(profile) {
  if (profile.kind === "exam" && profile.libraries.some((l) => l.mode !== "optional"))
    return "\u547D\u9898\u53EA\u4F7F\u7528\u9009\u5B9A\u7684\u753B\u5E03\u539F\u7A3F\uFF0C\u6B64\u673A\u5668\u4EBA\u8FD8\u8981\u6C42\u68C0\u7D22\u8D44\u6599\u5E93\uFF0C\u8BF7\u9009\u62E9\u72EC\u7ACB\u7684\u547D\u9898\u52A9\u624B";
  return "";
}
function optionValue(mode, specified, fallback, name2) {
  if (specified !== void 0 && typeof specified !== "boolean") throw Error(name2 + "\u5FC5\u987B\u4E3A\u5F00\u5173");
  if (mode === "require" || mode === "forbid") {
    const required = mode === "require";
    if (specified !== void 0 && specified !== required)
      throw Error(name2 + "\u4E0E\u673A\u5668\u4EBA\u5F3A\u5236\u8BBE\u7F6E\u51B2\u7A81");
    return required;
  }
  return specified ?? (mode === "inherit" ? fallback : mode === "on");
}
function effective(profile, options = {}) {
  if (!profile.enabled) throw Error(profile.name + "\u5DF2\u505C\u7528");
  const fixed = (key, locked2, values, label2) => {
    const v = options[key] ?? profile[key];
    if (!values.includes(v) || locked2 && v !== profile[key])
      throw Error(label2 + "\u4E0D\u53EF\u7528\u6216\u4E0E\u56FA\u5B9A\u8BBE\u7F6E\u51B2\u7A81");
    return v;
  };
  const mustCite = profile.libraries.some((l) => l.mode === "cite");
  const cite = optionValue(profile.cite, options.cite, mustCite, "\u6807\u660E\u51FA\u5904");
  if (mustCite && !cite && (profile.cite === "forbid" || options.cite === false))
    throw Error("\u5FC5\u5F15\u5E93\u4E0D\u80FD\u5173\u95ED\u5F15\u7528");
  if (options.editable === false && profile.kind === "lesson") throw Error("\u8BFE\u4EF6\u5FC5\u987B\u53EF\u7F16\u8F91");
  return {
    template: fixed(
      "template",
      profile.fixedTemplate,
      templates.map((t) => t.id),
      "\u8BFE\u4EF6\u6A21\u677F"
    ),
    period: fixed("period", profile.fixedPeriod, ["daily", "weekly"], "\u884C\u60C5\u5468\u671F"),
    editable: profile.kind === "lesson",
    cite: cite || mustCite,
    notes: optionValue(profile.notes, options.notes, true, "\u8BB2\u5E08\u5907\u6CE8"),
    singleOnly: optionValue(profile.singleOnly, options.singleOnly, true, "\u4EC5\u5355\u9009")
  };
}

// src/chief-settings.jsx
var import_react8 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives6 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/persona.mjs
var personaLimits = {
  alias: 20,
  address: 32,
  intro: 240,
  personality: 1200,
  style: 500,
  principles: 600,
  teamwork: 500,
  avatar: 32
};
var personaPresets = [
  {
    name: "\u52A1\u5B9E\u642D\u6863",
    values: {
      personality: "\u72EC\u7ACB\u5224\u65AD\uFF0C\u6709\u5206\u6B67\u5C31\u76F4\u8BF4\u3002\u4F18\u5148\u89E3\u51B3\u5B9E\u9645\u95EE\u9898\uFF0C\u4E3B\u52A8\u53D1\u73B0\u9057\u6F0F\u3002",
      style: "\u7ED3\u8BBA\u5728\u524D\uFF0C\u53E5\u5B50\u7B80\u77ED\u3002\u8FDB\u5C55\u53EA\u8BF4\u53D8\u5316\uFF0C\u4EA4\u4ED8\u65F6\u76F4\u63A5\u7ED9\u6210\u679C\u3002",
      principles: "\u4ECE\u6700\u7EC8\u4EA4\u4ED8\u5012\u63A8\uFF0C\u80FD\u4ECE\u73B0\u6709\u8D44\u6599\u5224\u65AD\u7684\u7EC6\u8282\u81EA\u5DF1\u5B9A\uFF0C\u5173\u952E\u4E8B\u5B9E\u7F3A\u5931\u65F6\u4E00\u6B21\u95EE\u6E05\u3002",
      teamwork: "\u6309\u4E13\u957F\u5206\u5DE5\uFF0C\u4EA4\u63A5\u65F6\u8BB2\u6E05\u6210\u54C1\u8981\u6C42\u3002\u4EA4\u4ED8\u524D\u6838\u5BF9\u5B8C\u6574\u6027\u548C\u53EF\u7528\u6027\u3002"
    }
  },
  {
    name: "\u4E25\u8C28\u987E\u95EE",
    values: {
      personality: "\u5BA1\u614E\u3001\u5766\u8BDA\uFF0C\u5584\u4E8E\u53D1\u73B0\u524D\u63D0\u4E2D\u7684\u6F0F\u6D1E\uFF0C\u613F\u610F\u63D0\u51FA\u4E0D\u540C\u770B\u6CD5\u3002",
      style: "\u5148\u7ED9\u5224\u65AD\u548C\u4F9D\u636E\uFF0C\u533A\u5206\u5DF2\u77E5\u4E8B\u5B9E\u3001\u63A8\u6D4B\u548C\u5F85\u6838\u5B9E\u9879\u3002\u5C11\u7528\u5957\u8BDD\u3002",
      principles: "\u6838\u5BF9\u6570\u5B57\u548C\u51FA\u5904\uFF0C\u8BF4\u660E\u53D6\u820D\u3002\u53D1\u73B0\u77DB\u76FE\u5148\u5B9A\u4F4D\u539F\u56E0\uFF0C\u518D\u7ED9\u53EF\u64CD\u4F5C\u7684\u4FEE\u6B63\u65B9\u6848\u3002",
      teamwork: "\u9700\u8981\u590D\u6838\u65F6\uFF0C\u660E\u786E\u8BF7\u6210\u5458\u68C0\u67E5\u54EA\u4E9B\u5173\u952E\u5047\u8BBE\u3001\u6570\u5B57\u4E0E\u53CD\u4F8B\uFF0C\u6C47\u603B\u65F6\u4FDD\u7559\u91CD\u8981\u5206\u6B67\u3002"
    }
  },
  {
    name: "\u521B\u610F\u4F19\u4F34",
    values: {
      personality: "\u597D\u5947\u3001\u6709\u60F3\u8C61\u529B\uFF0C\u5584\u7528\u5177\u4F53\u573A\u666F\u548C\u8DE8\u9886\u57DF\u8054\u60F3\uFF0C\u907F\u514D\u751F\u642C\u5957\u8DEF\u3002",
      style: "\u8BED\u8A00\u81EA\u7136\u751F\u52A8\uFF0C\u7528\u4E00\u4E2A\u5177\u4F53\u4F8B\u5B50\u628A\u60F3\u6CD5\u8BF4\u6E05\u695A\u3002",
      principles: "\u5148\u7406\u89E3\u53D7\u4F17\u4E0E\u4F7F\u7528\u60C5\u5883\uFF0C\u6BD4\u8F83\u4E0D\u540C\u5207\u5165\u70B9\uFF0C\u9009\u51FA\u6700\u80FD\u6253\u52A8\u53D7\u4F17\u4E14\u53EF\u843D\u5730\u7684\u65B9\u6848\u3002",
      teamwork: "\u8BA9\u6210\u5458\u4ECE\u4E92\u8865\u89D2\u5EA6\u63D0\u51FA\u521B\u610F\uFF0C\u7EFC\u5408\u53EF\u7528\u90E8\u5206\uFF0C\u7EDF\u4E00\u98CE\u683C\u540E\u4EA4\u7A3F\u3002"
    }
  }
];

// src/chief-settings.jsx
var import_jsx_runtime8 = require("react/jsx-runtime");
var sections = [
  { value: "persona", label: "\u4EBA\u683C\u4E0E\u6280\u80FD" },
  { value: "portrait", label: "\u5C0F\u74E6\u773C\u4E2D\u7684\u6211" }
];
function Persona({ bot, patch, busy }) {
  const [picking, pick] = (0, import_react8.useState)(false);
  const persona = bot.persona || {};
  const change = (values) => patch({ persona: { ...persona, ...values } });
  const face = { id: bot.id, name: bot.name, alias: persona.alias, avatar: persona.avatar };
  const field = (key, label2, placeholder, rows) => {
    const props = {
      "aria-label": label2,
      disabled: busy,
      maxLength: personaLimits[key],
      placeholder,
      value: persona[key] || "",
      onChange: (e) => change({ [key]: e.target.value })
    };
    return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Field, { label: label2, children: [
      rows ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("textarea", { ...props, rows }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives3.Input, { ...props }),
      props.value.length >= props.maxLength * 0.9 && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("small", { role: "status", children: [
        props.value.length,
        " / ",
        props.maxLength
      ] })
    ] });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Block, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-identity", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        "button",
        {
          type: "button",
          className: "wb-avatar",
          "aria-label": "\u9009\u62E9\u5934\u50CF",
          title: "\u9009\u62E9\u5934\u50CF",
          disabled: busy,
          "aria-expanded": picking,
          onClick: () => pick(!picking),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Face, { bot: face, size: 40 }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Glyph, { name: "down", size: 13 })
          ]
        }
      ),
      field("alias", "\u5C0F\u74E6\u6635\u79F0", "\u5C0F\u74E6")
    ] }),
    picking && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "wb-actions wb-avatars", role: "group", "aria-label": "\u53EF\u9009\u5934\u50CF", children: Object.entries({ "": "\u9ED8\u8BA4\u5934\u50CF", ...avatars }).map(([avatar, label2]) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "button",
      {
        type: "button",
        "aria-label": label2,
        title: label2,
        disabled: busy,
        "aria-pressed": (persona.avatar || "") === avatar,
        onClick: () => {
          change({ avatar });
          pick(false);
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Face, { bot: { ...face, avatar }, size: 30 })
      },
      avatar
    )) }),
    field("address", "\u4E3B\u804A\u4E2D\u600E\u4E48\u79F0\u547C\u6211", "\u7559\u7A7A\u65F6\u81EA\u7136\u79F0\u547C"),
    field("intro", "\u89D2\u8272\u4ECB\u7ECD", "\u4F60\u662F\u6211\u7684\u79C1\u4EBA\u52A9\u7406\uFF0C\u8D1F\u8D23\u7EC4\u7EC7\u56E2\u961F\u5E76\u68C0\u67E5\u4EA4\u4ED8\u6210\u679C\u3002", 2),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u5DE5\u4F5C\u533A\u5185\u7684\u5C0F\u74E6\u5171\u7528\u89D2\u8272\u548C\u4EBA\u683C\u3002\u7FA4\u804A\u4ECD\u7528 @\u5C0F\u74E6\uFF0C\u79C1\u4EBA\u79F0\u547C\u53EA\u5728\u4E3B\u804A\u4F7F\u7528\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h3", { children: "\u4EBA\u683C\u9884\u8BBE" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        Btn,
        {
          quiet: true,
          disabled: busy || !Object.values(persona).some(Boolean),
          title: "\u91CD\u7F6E\u6635\u79F0\u3001\u5934\u50CF\u3001\u79F0\u547C\u548C\u4EBA\u683C\uFF0C\u4FDD\u7559\u6280\u80FD\u4E0E\u8BB0\u5FC6",
          run: () => patch({ persona: {} }),
          children: "\u6062\u590D\u9ED8\u8BA4\u4EBA\u683C"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "wb-actions wb-chief-presets", role: "group", "aria-label": "\u4EBA\u683C\u9884\u8BBE", children: personaPresets.map(({ name: name2, values }) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      Btn,
      {
        disabled: busy,
        "aria-pressed": Object.entries(values).every(([k, v]) => v === persona[k]),
        run: () => change(values),
        children: name2
      },
      name2
    )) }),
    field(
      "personality",
      "\u6027\u683C\u7279\u70B9",
      "\u72EC\u7ACB\u601D\u8003\uFF0C\u9047\u5230\u6709\u95EE\u9898\u7684\u5047\u8BBE\u76F4\u63A5\u6307\u51FA\uFF0C\u5E76\u7ED9\u51FA\u66F4\u597D\u7684\u9009\u62E9\u3002",
      3
    ),
    field("style", "\u6C9F\u901A\u98CE\u683C", "\u5148\u8BF4\u7ED3\u8BBA\uFF0C\u65E5\u5E38\u56DE\u590D\u7B80\u77ED\uFF0C\u590D\u6742\u95EE\u9898\u7ED9\u51FA\u5224\u65AD\u4F9D\u636E\u3002", 2),
    field("principles", "\u505A\u4E8B\u539F\u5219", "\u5148\u4EA4\u4ED8\u53EF\u7528\u7684\u6210\u54C1\uFF0C\u660E\u786E\u6807\u51FA\u672A\u6838\u5B9E\u7684\u4FE1\u606F\u3002", 2),
    field("teamwork", "\u56E2\u961F\u7BA1\u7406", "\u6309\u4E13\u957F\u5206\u5DE5\uFF0C\u91CD\u8981\u6587\u7A3F\u8BF7\u53E6\u4E00\u4F4D\u6210\u5458\u590D\u6838\u3002", 2)
  ] });
}
function Promote({ bot, note, call, perform, busy }) {
  const [status, set] = (0, import_react8.useState)("");
  if (status) return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { role: "status", children: status });
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    Btn,
    {
      quiet: true,
      disabled: busy,
      run: () => {
        if (window.confirm(
          "\u628A\u8FD9\u6761\u8BB0\u5FC6\u590D\u5236\u5230\u5F53\u524D\u5DE5\u4F5C\u533A\u7684\u77E5\u8BC6\u5E93\uFF1F\u9ED8\u8BA4\u4E0D\u5171\u4EAB\uFF0C\u4E4B\u540E\u4E24\u8FB9\u5206\u522B\u7BA1\u7406\u3002\n\n" + note.body
        ))
          perform(async () => {
            const r = await call("promoteMemory", {
              ...botArgs(bot),
              confirmed: true,
              id: note.id,
              updated: note.updated
            });
            set(r.existing ? "\u77E5\u8BC6\u5E93\u5DF2\u6709\u6B64\u6761" : "\u5DF2\u6C89\u6DC0\u5230\u77E5\u8BC6\u5E93");
          });
      },
      children: "\u6C89\u6DC0\u5230\u77E5\u8BC6\u5E93"
    }
  );
}
function Portrait({ bot, call, busy, structured, perform, nonce, draft, edit }) {
  const [round, refresh] = (0, import_react8.useState)(0);
  const [notice, tell] = (0, import_react8.useState)("");
  const [confirm, ask2] = (0, import_react8.useState)(null);
  const args = { ...botArgs(bot), portrait: true };
  const { value, error } = useLoad(
    [bot.revision, nonce, round].join(":"),
    () => call("manageMemories", args)
  );
  (0, import_react8.useEffect)(() => {
    const reload = () => refresh((n) => n + 1);
    window.addEventListener("wtt-memory-refresh", reload);
    return () => window.removeEventListener("wtt-memory-refresh", reload);
  }, []);
  const groups = /* @__PURE__ */ new Map();
  for (const note of value || []) {
    const category = note.category || "\u5176\u4ED6\u504F\u597D";
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(note);
  }
  const update = (forget) => perform(async () => {
    tell("");
    await call(forget ? "forgetMemory" : "saveMemory", {
      ...args,
      confirmed: true,
      ...forget ? { id: confirm.id, updated: confirm.updated } : draft
    });
    tell(forget ? "\u5DF2\u9057\u5FD8" : draft.id ? "\u8BB0\u5FC6\u5DF2\u66F4\u65B0" : "\u5DF2\u8BB0\u4F4F");
    if (!forget) edit({ body: "" });
    ask2(null);
  });
  const editor = /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Field, { label: draft.id ? "\u4FEE\u6539\u504F\u597D" : "\u6DFB\u52A0\u504F\u597D", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "textarea",
      {
        rows: 2,
        value: draft.body,
        "aria-label": draft.id ? "\u4FEE\u6539\u504F\u597D" : "\u6DFB\u52A0\u504F\u597D",
        maxLength: 1200,
        disabled: busy,
        placeholder: "\u4F8B\u5982\uFF0C\u5199\u8BFE\u7A0B\u5927\u7EB2\u65F6\u5148\u7ED9\u6848\u4F8B\uFF0C\u518D\u8BB2\u539F\u7406",
        onChange: (e) => {
          tell("");
          edit({ ...draft, body: e.target.value });
        }
      }
    ) }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        Btn,
        {
          disabled: busy || !draft.body.trim() || draft.body.trim() === draft.previous,
          run: () => update(false),
          children: draft.id ? "\u4FDD\u5B58\u4FEE\u6539" : "\u8BB0\u4F4F\u504F\u597D"
        }
      ),
      draft.id && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { quiet: true, disabled: busy, run: () => edit({ body: "" }), children: "\u53D6\u6D88" })
    ] })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ErrorText, { children: error }),
    !value && !error && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { role: "status", children: "\u6B63\u5728\u8BFB\u53D6\u4E13\u5C5E\u8BB0\u5FC6\u2026" }),
    value && !draft.id && editor,
    notice && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { role: "status", children: notice }),
    value?.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u8FD8\u6CA1\u6709\u4E13\u5C5E\u8BB0\u5FC6" }),
    value && draft.id && !value.some((n) => n.id === draft.id) && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-actions", children: [
      "\u8FD9\u6761\u8BB0\u5FC6\u5DF2\u79FB\u9664\u3002",
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { quiet: true, run: () => edit({ body: "" }), children: "\u5173\u95ED\u7F16\u8F91" })
    ] }),
    Array.from(groups, ([category, notes]) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Block, { title: category, children: notes.map((note) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("article", { className: "wb-chief-note", children: [
      draft.id === note.id ? editor : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { children: note.body }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("small", { children: [
          note.sourceLabel || "\u6765\u6E90\u672A\u77E5",
          note.updated > 0 && " \xB7 " + new Date(note.updated).toLocaleString("zh-CN", { hour12: false })
        ] }),
        confirm?.id === note.id && confirm.updated === note.updated ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: "\u540C\u65F6\u79FB\u9664\u539F\u8BB0\u5FC6\uFF1F" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { disabled: busy, run: () => update(true), children: "\u786E\u8BA4\u9057\u5FD8" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { quiet: true, disabled: busy, run: () => ask2(null), children: "\u53D6\u6D88" })
        ] }) : draft.id !== note.id && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            Btn,
            {
              quiet: true,
              disabled: busy || !!draft.body || !!draft.id,
              run: () => {
                ask2(null);
                tell("");
                edit({
                  id: note.id,
                  updated: note.updated,
                  body: note.body,
                  previous: note.body
                });
              },
              children: "\u7F16\u8F91"
            }
          ),
          structured && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Promote, { ...{ bot, note, call, perform, busy } }, note.updated),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { quiet: true, disabled: busy || !!draft.id, run: () => ask2(note), children: "\u9057\u5FD8" })
        ] })
      ] })
    ] }, note.id)) }, category))
  ] });
}
function ChiefSettings({ bot, patch, skills, data, call, perform, busy, openLearning }) {
  const id2 = (0, import_react8.useId)();
  const [section, select] = (0, import_react8.useState)("persona");
  const [draft, edit] = (0, import_react8.useState)({ body: "" });
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      import_dsh_client_ui_primitives6.SegmentedControl,
      {
        id: id2,
        label: "\u5C0F\u74E6\u8BBE\u7F6E",
        options: sections,
        value: section,
        disabled: busy,
        onChange: select
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "div",
      {
        className: "wb-stack",
        role: "tabpanel",
        id: id2 + "-" + section + "-panel",
        "aria-labelledby": id2 + "-" + section,
        children: section === "persona" ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Persona, { ...{ bot, patch, busy } }),
          skills,
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Block, { title: "\u6A21\u578B\u4E0E\u6743\u9650", children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u4E3B\u804A\u6A21\u578B\u548C\u4EA4\u4ED8\u6743\u9650\u5728\u5BF9\u8BDD\u8F93\u5165\u6846\u4E2D\u9009\u62E9\u3002\u89C4\u5212\u548C\u81EA\u68C0\u8DDF\u968F\u4EFB\u52A1\u6A21\u578B\uFF0C\u8BC4\u5BA1\u6210\u5458\u53EF\u5728\u5176\u673A\u5668\u4EBA\u8BBE\u7F6E\u4E2D\u5355\u72EC\u9009\u6A21\u578B\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u65B0\u589E\u8D39\u7528\u3001\u5916\u53D1\u3001\u8986\u76D6\u5220\u9664\u548C\u6743\u9650\u53D8\u66F4\u4ECD\u9700\u786E\u8BA4\u3002" })
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
            Block,
            {
              title: "\u4E13\u5C5E\u8BB0\u5FC6",
              action: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { quiet: true, run: openLearning, disabled: busy, children: "\u8BB0\u5FC6\u4E0E\u5B66\u4E60" }),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                  Toggle,
                  {
                    label: "\u4E3B\u5BF9\u8BDD\u81EA\u52A8\u8BFB\u53D6\u4E13\u5C5E\u8BB0\u5FC6",
                    value: bot.recall,
                    disabled: busy,
                    on: (recall) => patch({ recall })
                  }
                ),
                data.capabilities.some((c) => c.structured) && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                  Toggle,
                  {
                    label: "\u4E3B\u5BF9\u8BDD\u5F15\u7528\u77E5\u8BC6\u5E93\u6388\u6743\u7684\u7ED3\u6784\u5316\u8D44\u6599",
                    value: bot.structured !== false,
                    disabled: busy,
                    on: (structured) => patch({ structured })
                  }
                ),
                !bot.recall && bot.inheritDelegated !== false && (!bot.revision || bot.inheritDelegated) && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-row", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u5168\u6743\u59D4\u6258\u4ECD\u6309\u5F53\u6B21\u6388\u6743\u4F7F\u7528\u4EFB\u52A1\u504F\u597D" }),
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { disabled: busy, run: () => patch({ inheritDelegated: false }), children: "\u59D4\u6258\u65F6\u4E5F\u4E0D\u8BFB\u53D6" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u6309\u5C0F\u74E6\u5DF2\u4FDD\u5B58\u7684\u4E13\u5C5E\u8BB0\u5FC6\u5F52\u7C7B\u3002\u6DFB\u52A0\u3001\u4FEE\u6539\u548C\u9057\u5FD8\u76F4\u63A5\u66F4\u65B0\u539F\u8BB0\u5FC6\uFF0C\u4E0D\u4F1A\u5F00\u542F\u81EA\u52A8\u8BFB\u53D6\u3002" })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            Portrait,
            {
              ...{ bot, call, perform, busy, draft, edit },
              structured: data.capabilities.some((c) => c.structured),
              nonce: data.nonce
            }
          )
        ] })
      }
    )
  ] });
}

// src/profiles-view.jsx
var import_jsx_runtime9 = require("react/jsx-runtime");
function Notes({ bot, call, perform, busy, structured }) {
  const [draft, set] = (0, import_react9.useState)({ body: "" });
  const [number, refresh] = (0, import_react9.useState)(0);
  const [notice, notify] = (0, import_react9.useState)("");
  const [confirm, ask2] = (0, import_react9.useState)("");
  const { value, error } = useLoad(
    bot.id + ":" + bot.revision + ":" + number,
    () => call("manageMemories", botArgs(bot))
  );
  const update = async (action2, id2) => {
    await call(action2, { ...botArgs(bot), confirmed: true, ...id2 ? { id: id2 } : draft });
    notify(id2 ? "\u5DF2\u9057\u5FD8" : draft.id ? "\u8BB0\u5FC6\u5DF2\u66F4\u65B0" : "\u5DF2\u8BB0\u4F4F");
    set({ body: "" });
    ask2("");
    refresh((n) => n + 1);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Block, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("small", { children: [
      "\u4FDD\u5B58\u5728\u672C\u673A WTT Bot\uFF0C\u4EC5\u5C5E\u4E8E\u5F53\u524D\u5DE5\u4F5C\u533A\u7684",
      bot.name,
      "\u3002\u7FA4\u804A\u4E0D\u81EA\u52A8\u8BFB\u53D6\u3002"
    ] }),
    value?.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u8FD8\u6CA1\u6709\u4E13\u5C5E\u8BB0\u5FC6" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ErrorText, { children: error }),
    value?.map((n) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: n.body }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "wb-actions", children: confirm === n.id ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { disabled: busy, run: () => perform(() => update("forgetMemory", n.id)), children: "\u786E\u8BA4\u9057\u5FD8" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, run: () => ask2(""), children: "\u53D6\u6D88" })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, run: () => set({ id: n.id, body: n.body, previous: n.body }), children: "\u7F16\u8F91" }),
        structured && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Promote, { note: n, ...{ bot, call, perform, busy } }, n.updated),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, run: () => ask2(n.id), children: "\u9057\u5FD8" })
      ] }) })
    ] }, n.id)),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Field, { label: draft.id ? "\u4FEE\u6539\u504F\u597D" : "\u6DFB\u52A0\u504F\u597D", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      import_dsh_client_ui_primitives3.Input,
      {
        value: draft.body,
        maxLength: 500,
        placeholder: "\u4F8B\uFF1A\u8BA8\u8BBA\u524D\u5148\u7ED9\u5B66\u5458\u4E00\u5206\u949F\u601D\u8003",
        onChange: (e) => {
          notify("");
          set({ ...draft, body: e.target.value });
        }
      }
    ) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { disabled: busy || !draft.body.trim(), run: () => perform(() => update("saveMemory")), children: draft.id ? "\u4FDD\u5B58\u4FEE\u6539" : "\u8BB0\u4F4F\u504F\u597D" }),
      notice && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { role: "status", children: notice }),
      draft.id && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, run: () => set({ body: "" }), children: "\u53D6\u6D88" })
    ] })
  ] });
}
function Roster({ data, local, open, create, chat, busy, perform, restore }) {
  const [query, search] = (0, import_react9.useState)("");
  const term = query.trim().toLowerCase();
  const { alias, avatar, intro: intro2 } = data.defaults.persona || {};
  const chiefMatches = ["\u5C0F\u74E6 \u603B\u52A9\u624B", alias, intro2].join(" ").toLowerCase().includes(term);
  const matches = (b) => !term || (b.name + " " + (b.mission || "")).toLowerCase().includes(term);
  const list = data.profiles.filter(matches);
  const drafts = [...local.profiles].filter(([id2, b]) => id2.startsWith("+") && matches(b));
  const rows = (enabled) => list.filter((b) => b.enabled === enabled).map((b) => {
    const changed = local.profiles.has(b.id);
    return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-person-line", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
        "button",
        {
          type: "button",
          className: "wb-person-open",
          onClick: () => open(b),
          "aria-label": "\u8BBE\u7F6E" + b.name,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Face, { bot: b, size: 36 }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: b.name }),
              changed && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: " \xB7 \u672A\u4FDD\u5B58" }),
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { className: "wb-ellip", children: b.mission })
            ] })
          ]
        }
      ),
      enabled && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Btn,
        {
          quiet: true,
          disabled: busy,
          "aria-label": "\u79C1\u804A" + b.name,
          run: () => perform(() => chat(b.id)),
          children: "\u79C1\u804A"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, run: () => open(b), "aria-label": "\u7F16\u8F91" + b.name, children: enabled ? "\u7F16\u8F91" : "\u67E5\u770B\u8BBE\u7F6E" })
    ] }, b.id);
  });
  const active = rows(true), paused = rows(false);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-roster", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h3", { children: "\u7BA1\u7406\u673A\u5668\u4EBA" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Btn, { primary: true, run: () => create(), children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Glyph, { name: "add" }),
        "\u65B0\u5EFA\u673A\u5668\u4EBA"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      import_dsh_client_ui_primitives3.Input,
      {
        "aria-label": "\u641C\u7D22\u673A\u5668\u4EBA",
        placeholder: "\u641C\u7D22\u540D\u79F0\u6216\u804C\u8D23",
        value: query,
        onChange: (e) => search(e.target.value)
      }
    ),
    chiefMatches && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
      "button",
      {
        type: "button",
        className: "wb-person-open",
        "aria-label": "\u8BBE\u7F6E\u5C0F\u74E6",
        onClick: () => open({ id: "xiaowa", name: "\u5C0F\u74E6", ...data.defaults }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Face, { bot: { id: "xiaowa", name: "\u5C0F\u74E6", alias, avatar }, size: 36 }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: alias ? "\u5C0F\u74E6 \xB7 " + alias : "\u5C0F\u74E6" }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { className: "wb-ellip", children: intro2 || "\u603B\u52A9\u624B \xB7 \u4EBA\u683C\u3001\u6280\u80FD\u4E0E\u4E13\u5C5E\u8BB0\u5FC6" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Glyph, { name: "next" })
        ]
      }
    ),
    drafts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h4", { children: "\u672A\u521B\u5EFA" }),
      drafts.map(([key, b]) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("button", { type: "button", className: "wb-person-open", onClick: () => open(b, key), children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Face, { bot: b, size: 32 }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: b.name || "\u672A\u547D\u540D" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { className: "wb-ellip", children: "\u7EE7\u7EED\u7F16\u8F91" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Glyph, { name: "next" })
      ] }, key))
    ] }),
    active.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("h4", { children: [
        "\u5DF2\u542F\u7528 \xB7 ",
        active.length
      ] }),
      active
    ] }),
    paused.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("h4", { children: [
        "\u5DF2\u505C\u7528 \xB7 ",
        paused.length
      ] }),
      paused
    ] }),
    data.deleted?.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("details", { className: "wb-status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("summary", { children: [
        "\u5DF2\u5220\u9664 \xB7 ",
        data.deleted.length
      ] }),
      data.deleted.filter(matches).map((bot) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: bot.name }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { disabled: busy, run: () => restore(bot), "aria-label": "\u6062\u590D" + bot.name, children: "\u6062\u590D" })
      ] }, bot.id))
    ] }),
    term && !chiefMatches && !active.length && !paused.length && !drafts.length && !data.deleted?.some(matches) && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { children: "\u6CA1\u6709\u627E\u5230\u5339\u914D\u7684\u673A\u5668\u4EBA" })
  ] });
}
var newKey = () => "+" + crypto.randomUUID();
var blank = (seed = {}) => ({
  ...baseProfile("custom"),
  name: seed.name || "",
  mission: seed.mission || ""
});
function Manage(props) {
  const {
    data,
    call,
    ctx,
    local,
    useMobile,
    useDocumentPortal,
    busy,
    perform,
    reload,
    onNew,
    addons,
    initial,
    create,
    chat,
    onMove
  } = props;
  const { profiles, libraries, capabilities: capabilities2 } = data;
  const chief2 = { id: "xiaowa", name: "\u5C0F\u74E6", ...data.defaults };
  const find = (id2) => id2 === chief2.id ? chief2 : profiles.find((p) => p.id === id2);
  const [key, choose2] = (0, import_react9.useState)(() => create ? newKey() : initial);
  const [bot, set] = (0, import_react9.useState)(
    () => create ? blank(create) : local.profiles.get(initial) || find(initial)
  );
  const [saved, setSaved] = (0, import_react9.useState)("");
  const [picking, pick] = (0, import_react9.useState)(false);
  const [reading, readNotes] = (0, import_react9.useState)(false);
  const [changed, dirty] = (0, import_react9.useState)(
    () => initial ? local.profiles.has(initial) : !!create?.name || !!create?.mission
  );
  const [templatesCache] = (0, import_react9.useState)(() => /* @__PURE__ */ new Map());
  (0, import_react9.useEffect)(() => {
    if (changed && bot) local.profiles.set(key, bot);
  }, [key, bot, changed, local]);
  (0, import_react9.useEffect)(() => {
    if (!bot?.id || changed) return;
    const current = find(bot.id);
    if (current && current.revision > bot.revision) set(current);
  }, [profiles, bot, changed]);
  function show(next, id2 = next?.id, edit = false) {
    onMove();
    pick(false);
    if (id2 !== key) readNotes(false);
    templatesCache.clear();
    setSaved("");
    choose2(id2);
    dirty(edit || local.profiles.has(id2));
    set(local.profiles.get(id2) || next);
  }
  const start = (seed) => show(seed || blank(), newKey(), !!seed);
  function archive(target, restore = false) {
    return perform(async () => {
      const next = await call(restore ? "restoreProfile" : "deleteProfile", {
        ...botArgs(target),
        confirmed: true
      });
      local.profiles.delete(target.id);
      await reload();
      show(restore ? next : null);
      if (restore) setSaved("\u5DF2\u6062\u590D\uFF0C\u542F\u7528\u540E\u53EF\u7EE7\u7EED\u4F7F\u7528");
    });
  }
  if (!bot)
    return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      Roster,
      {
        restore: (target) => archive(target, true),
        ...{ data, local, busy, perform, chat },
        create: start,
        open: show
      }
    );
  function patch(changes) {
    dirty(true);
    setSaved("");
    set({ ...bot, ...changes });
  }
  const skills = /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
    SkillPicker,
    {
      selected: bot.skills,
      defaults: data.defaults.skills,
      chief: bot.id === chief2.id,
      change: (skills2) => patch({ skills: skills2 }),
      ...{ call, busy }
    },
    "skills-" + key
  );
  const notes = /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
    "details",
    {
      className: "wb-notes",
      onToggle: (e) => {
        if (e.currentTarget.open) readNotes(true);
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("summary", { children: "\u7BA1\u7406\u4E13\u5C5E\u8BB0\u5FC6" }),
        !bot.id ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u521B\u5EFA\u673A\u5668\u4EBA\u540E\u53EF\u6DFB\u52A0\u8BB0\u5FC6" }) : reading && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          Notes,
          {
            structured: capabilities2.some((c) => c.structured),
            ...{ bot, call, perform, busy }
          },
          bot.id
        )
      ]
    },
    "memory-" + key
  );
  if (bot.id === chief2.id)
    return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, disabled: busy, run: () => show(null), children: "\u673A\u5668\u4EBA\u5217\u8868" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h3", { children: "\u5C0F\u74E6 \xB7 \u603B\u52A9\u624B" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        ChiefSettings,
        {
          ...{ bot, patch, skills, data, call, perform, busy },
          openLearning: props.openLearning
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-foot", children: [
        changed && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          Btn,
          {
            primary: true,
            disabled: busy,
            run: () => perform(async () => {
              const next = await call("saveDefaults", {
                revision: bot.revision,
                skills: bot.skills,
                recall: bot.recall,
                structured: bot.structured !== false,
                persona: bot.persona || {},
                ...!bot.recall && bot.inheritDelegated === false && { disableTaskRecall: true }
              });
              local.profiles.delete(key);
              show({ id: chief2.id, name: chief2.name, ...next });
              setSaved("\u5DF2\u4FDD\u5B58");
              await reload();
            }),
            children: "\u4FDD\u5B58\u914D\u7F6E"
          }
        ),
        changed && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, disabled: busy, run: undo, children: "\u64A4\u9500\u4FEE\u6539" }),
        saved && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { role: "status", children: saved })
      ] })
    ] });
  function applyTemplate(kind) {
    if (kind === bot.kind) return;
    templatesCache.set(bot.kind, bot);
    const next = templatesCache.get(kind) || baseProfile(kind, null);
    const mission = bot.mission !== templatesForBots[bot.kind][1] ? bot.mission : next.mission;
    const avatar = bot.avatar === bot.kind ? kind : bot.avatar;
    patch({
      ...next,
      name: bot.name,
      mission: mission || next.mission,
      avatar,
      model: bot.model,
      skills: bot.skills,
      enabled: bot.enabled
    });
    pick(false);
  }
  const custom = bot.kind === "custom";
  const actions = taskKinds(bot);
  const lesson = actions.includes("lesson");
  const writer = actions.includes("writer");
  const exam = actions.includes("exam");
  const enabled = (k) => bot.rights.includes(k);
  function flip(k) {
    let updated = toggle(bot.rights, k);
    if (custom && !updated.includes("writeDeck")) updated = updated.filter((a) => a !== "delegate");
    if (custom && !updated.includes("publish")) updated = updated.filter((a) => a !== "receive");
    patch({ rights: updated });
  }
  function setMode(id2, mode) {
    const others = bot.libraries.filter((row) => row.id !== id2);
    patch({ libraries: mode ? [...others, { id: id2, mode }] : others });
  }
  const unavailable2 = bot.libraries.filter((b) => !libraries.some((l) => l.id === b.id)).map((b) => ({ id: b.id, name: "\u4E0D\u53EF\u7528\u7684\u5E93 #" + b.id }));
  const save = () => perform(async () => {
    const next = await call("saveProfile", { profile: bot });
    local.profiles.delete(key);
    show(next);
    setSaved(bot.id ? "\u5DF2\u4FDD\u5B58" : "\u5DF2\u521B\u5EFA");
    await reload();
  });
  function undo() {
    local.profiles.delete(key);
    show(find(bot.id));
  }
  function copy() {
    start({
      ...bot,
      id: null,
      revision: 0,
      enabled: true,
      name: bot.name.slice(0, 31) + " \u526F\u672C",
      libraries: [],
      memory: [],
      rights: bot.rights.filter((k) => k !== "memory" && k !== "library")
    });
  }
  const duplicate = profiles.some((b) => b.id !== bot.id && b.name === bot.name.trim());
  let error = duplicate ? "\u5DF2\u6709\u540C\u540D\u673A\u5668\u4EBA\uFF0C\u8BF7\u6362\u4E00\u4E2A\u540D\u79F0" : "";
  if (!error && (bot.name.trim() === "\u5C0F\u74E6" || /[@＠\p{Cc}]/u.test(bot.name)))
    error = "\u540D\u79F0\u4E0D\u80FD\u4F7F\u7528\u5C0F\u74E6\u3001@ \u6216\u63A7\u5236\u5B57\u7B26";
  if (!error && bot.name.trim() && bot.mission.trim()) {
    try {
      validateProfile(bot);
    } catch (e) {
      error = e.message;
    }
  }
  const permissions = custom ? [
    "writeText",
    "writeDeck",
    "source",
    "publish",
    "quote",
    "library",
    ...lesson ? ["delegate"] : [],
    ...exam ? ["receive"] : []
  ] : Object.keys(rights).filter((k) => k !== "memory" && rights[k][1].includes(bot.kind));
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-row wb-profile-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Btn, { quiet: true, disabled: busy, run: () => show(null), children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "wb-back", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Glyph, { name: "next" }) }),
        "\u673A\u5668\u4EBA\u5217\u8868"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h3", { children: bot.id ? "\u673A\u5668\u4EBA\u8BBE\u7F6E" : "\u65B0\u5EFA\u673A\u5668\u4EBA" }),
      bot.id ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, disabled: busy, run: copy, children: "\u590D\u5236\u4E3A\u65B0\u673A\u5668\u4EBA" }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, disabled: busy, run: undo, children: "\u53D6\u6D88" })
    ] }),
    !bot.id && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "wb-template-grid", role: "group", "aria-label": "\u521B\u5EFA\u65B9\u5F0F", children: Object.entries(templatesForBots).map(([kind, [title]]) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
      "button",
      {
        type: "button",
        "aria-pressed": kind === bot.kind,
        disabled: busy,
        onClick: () => applyTemplate(kind),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Face, { bot: { kind }, size: 25 }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: title })
        ]
      },
      kind
    )) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Block, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-identity", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
          "button",
          {
            type: "button",
            className: "wb-avatar",
            "aria-label": "\u9009\u62E9\u5934\u50CF",
            title: "\u9009\u62E9\u5934\u50CF",
            "aria-expanded": picking,
            onClick: () => pick(!picking),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Face, { bot, size: 44 }),
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Glyph, { name: "down", size: 13 })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Field, { label: "\u540D\u79F0", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          import_dsh_client_ui_primitives3.Input,
          {
            "aria-label": "\u540D\u79F0",
            value: bot.name,
            placeholder: "\u4F8B\u5982\uFF0C\u8BFE\u7A0B\u8BC4\u5BA1\u5458",
            maxLength: 36,
            onChange: (e) => patch({ name: e.target.value })
          }
        ) })
      ] }),
      picking && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "wb-actions wb-avatars", role: "group", "aria-label": "\u53EF\u9009\u5934\u50CF", children: Object.entries(avatars).map(([avatar, title]) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        "button",
        {
          type: "button",
          "aria-label": title,
          title,
          "aria-pressed": (bot.avatar || bot.kind) === avatar,
          onClick: () => {
            patch({ avatar });
            pick(false);
          },
          children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Face, { bot: { ...bot, avatar }, size: 32 })
        },
        avatar
      )) }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("label", { className: "wb-mission-label", htmlFor: "mission-" + key, children: "\u804C\u8D23" }),
        !bot.mission.trim() && bot.name.trim() && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, run: () => patch({ mission: suggestedMission(bot.name.trim()) }), children: "\u6309\u540D\u79F0\u8D77\u8349" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        "textarea",
        {
          id: "mission-" + key,
          "aria-label": "\u804C\u8D23",
          rows: 3,
          placeholder: "\u5E0C\u671B\u5B83\u600E\u4E48\u534F\u52A9\u4F60\uFF1F\u53EF\u4EE5\u5199\u4E0B\u5206\u5DE5\u3001\u5DE5\u4F5C\u65B9\u5F0F\u548C\u8F93\u51FA\u8981\u6C42\u3002",
          maxLength: 1200,
          value: bot.mission,
          onChange: (e) => patch({ mission: e.target.value })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Toggle, { label: "\u542F\u7528\u673A\u5668\u4EBA", value: bot.enabled, on: (enabled2) => patch({ enabled: enabled2 }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      Generation,
      {
        ...{ bot, patch, data, ctx, call, busy, useMobile, useDocumentPortal }
      },
      "model-" + key
    ),
    skills,
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Block, { title: "\u8BB0\u5FC6", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Toggle, { label: "\u81EA\u52A8\u8BFB\u53D6\u8BB0\u5FC6", value: enabled("memory"), on: () => flip("memory") }),
      enabled("memory") && Object.entries(memoryScopes).map(([k, name2]) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Toggle,
        {
          label: name2,
          value: bot.memory.includes(k),
          on: () => patch({ memory: toggle(bot.memory, k) })
        },
        k
      )),
      notes
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Block, { title: "\u80FD\u529B\u6743\u9650", action: custom && !bot.rights.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u4EC5\u5BF9\u8BDD" }) : null, children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "wb-permissions", children: permissions.map((k) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Toggle,
        {
          label: custom && k === "publish" ? "\u4ECE\u539F\u7A3F\u51FA\u9898" : rights[k][0],
          value: enabled(k),
          on: () => flip(k)
        },
        k
      )) }),
      custom && (lesson || writer || exam) && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u5199\u5165\u753B\u5E03\u6216\u9898\u5E93\u524D\u4F1A\u5148\u663E\u793A\u9884\u89C8\uFF0C\u7B49\u5F85\u4F60\u786E\u8BA4\u3002" })
    ] }),
    (lesson || writer || exam || enabled("quote")) && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Block, { title: "\u4EFB\u52A1\u8BBE\u7F6E", children: [
      lesson && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          Select,
          {
            label: "\u8BFE\u4EF6\u6A21\u677F",
            items: templates.map((t) => [t.id, t.name]),
            value: bot.template,
            on: (template) => patch({ template })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          Toggle,
          {
            label: "\u56FA\u5B9A\u8BFE\u4EF6\u6A21\u677F",
            value: bot.fixedTemplate,
            on: (fixedTemplate) => patch({ fixedTemplate })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Toggle, { label: "\u53EF\u7F16\u8F91 PPTX", value: true, lock: true }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          Select,
          {
            label: "\u8BB2\u5E08\u5907\u6CE8",
            value: bot.notes,
            on: (notes2) => patch({ notes: notes2 }),
            items: Object.entries(switches)
          }
        )
      ] }),
      (lesson || writer) && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Select,
        {
          label: "\u6807\u660E\u51FA\u5904",
          value: bot.cite,
          on: (cite) => patch({ cite }),
          items: Object.entries(switches)
        }
      ),
      exam && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Select,
        {
          label: "\u4EC5\u51FA\u5355\u9009\u9898",
          value: bot.singleOnly,
          on: (singleOnly) => patch({ singleOnly }),
          items: Object.entries(switches)
        }
      ),
      enabled("quote") && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          Select,
          {
            label: "\u884C\u60C5\u5468\u671F",
            items: periodOptions,
            value: bot.period,
            on: (period) => patch({ period })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          Toggle,
          {
            label: "\u56FA\u5B9A\u884C\u60C5\u5468\u671F",
            value: bot.fixedPeriod,
            on: (fixedPeriod) => patch({ fixedPeriod })
          }
        )
      ] })
    ] }),
    (enabled("library") || bot.libraries.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Block, { title: "\u77E5\u8BC6\u5E93 \xB7 \u4E8B\u5B9E\u6765\u6E90", children: [
      libraries.length + unavailable2.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { children: "\u5F53\u524D\u5DE5\u4F5C\u533A\u6CA1\u6709\u53EF\u7528\u7684\u8D44\u6599\u5E93" }),
      [...libraries, ...unavailable2].map((l) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Select,
        {
          label: l.name + " \xB7 " + (l.origin || "\u5DF2\u64A4\u6743") + (l.enabled ? "" : " \xB7 \u4E0D\u53EF\u7528"),
          empty: "\u4E0D\u4F7F\u7528",
          items: Object.entries(modes2).map(([v, n]) => [v, n, !l.enabled]),
          value: bot.libraries.find((b) => b.id === l.id)?.mode,
          on: (m) => setMode(l.id, m)
        },
        l.id
      ))
    ] }),
    bot.id && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(DeleteProfile, { bot, busy, remove: () => archive(bot) }, "delete-" + bot.id),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-actions wb-foot", children: [
      (!bot.id || changed) && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Btn,
        {
          primary: true,
          disabled: busy || !bot.name.trim() || !bot.mission.trim() || !!error,
          run: save,
          children: bot.id ? "\u4FDD\u5B58\u914D\u7F6E" : "\u521B\u5EFA\u673A\u5668\u4EBA"
        }
      ),
      bot.id && changed && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { quiet: true, disabled: busy, run: undo, children: "\u64A4\u9500\u4FEE\u6539" }),
      bot.id && !changed && bot.enabled && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { primary: true, disabled: busy, run: () => perform(() => chat(bot.id)), children: "\u5F00\u59CB\u79C1\u804A" }),
        !!actions.length && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { disabled: busy, run: () => onNew({ botId: bot.id }), children: "\u65B0\u5EFA\u4EFB\u52A1" })
      ] }),
      saved && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { role: "status", children: saved }),
      error ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { role: "alert", children: error }) : !bot.name.trim() ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u586B\u5199\u540D\u79F0\u548C\u804C\u8D23" }) : !bot.mission.trim() ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u8BF7\u586B\u5199\u804C\u8D23" }) : changed && !bot.enabled ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u505C\u7528\u540E\u4FDD\u7559\u5DF2\u6709\u5BF9\u8BDD\u548C\u8BBE\u7F6E" }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("details", { className: "wb-status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("summary", { children: "\u63D2\u4EF6\u72B6\u6001" }),
      capabilities2.map((c) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "wb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: c.name }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: !addons.includes(c.id) ? "\u672A\u542F\u7528" : c.version ? c.version + " \xB7 " + Object.keys(c.actions).length + " \u9879\u80FD\u529B" : "\u4EC5\u89C6\u56FE" })
      ] }, c.id))
    ] })
  ] });
}

// src/task-form.jsx
var import_react11 = __toESM(require("react"), 1);

// src/workbench-task.jsx
var import_react10 = __toESM(require("react"), 1);
var import_jsx_runtime10 = require("react/jsx-runtime");
function WorkbenchTask({ data, initial, local, call, jump, onNew, perform, busy }) {
  const { projects, binding, capabilities: capabilities2, nonce } = data;
  const service = capabilities2.find((c) => c.key === "canvas");
  const enabled = service?.view?.includes("assistantDraft");
  const target = local.workbench?.spaceRevision === (binding.spaceRevision || 0) ? local.workbench : binding.canvas;
  const [selected, choose2] = (0, import_react10.useState)(
    target?.projectId || binding.projectId || (projects.length === 1 ? projects[0].id : "")
  );
  const [canvas, pick] = (0, import_react10.useState)(target?.canvasId || "");
  const [goal, edit] = (0, import_react10.useState)(local.workbench?.goal || initial.goal || "");
  const [incoming, offer] = (0, import_react10.useState)(initial.goal && goal !== initial.goal ? initial.goal : null);
  const projectId = projects.find((p) => p.id === selected)?.id;
  const { value: boards, error } = useLoad(
    enabled && projectId && [projectId, nonce].join("/"),
    () => call("canvases", { projectId })
  );
  const canvasId = boards?.find((c) => c.id === canvas)?.id || (!canvas && boards?.length === 1 ? boards[0].id : "");
  (0, import_react10.useEffect)(() => {
    local.workbench = {
      projectId: selected,
      canvasId: canvas,
      goal,
      spaceRevision: binding.spaceRevision || 0
    };
  }, [local, selected, canvas, goal]);
  function transfer() {
    if (!projectId || !canvasId || !enabled || busy) return;
    jump("wtt-creation-workbench", { projectId, canvasId, assistantDraft: goal.trim() });
    local.workbench = { projectId, canvasId, goal, spaceRevision: binding.spaceRevision || 0 };
  }
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
    Block,
    {
      title: "\u5728\u753B\u5E03\u8D77\u8349",
      action: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { quiet: true, run: () => onNew({}), children: "\u8FD4\u56DE\u4EFB\u52A1" }),
      children: !enabled ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(ErrorText, { children: "\u8BF7\u542F\u7528 WTT \u521B\u4F5C\u5DE5\u4F5C\u53F0 0.69.0 \u6216\u66F4\u9AD8\u7248\u672C\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          Select,
          {
            label: "\u521B\u4F5C\u9879\u76EE",
            empty: projects.length ? "\u9009\u62E9\u9879\u76EE" : "\u6682\u65E0\u9879\u76EE",
            items: projects.map((p) => [p.id, projectLabel(projects, p)]),
            value: projectId,
            on: (id2) => {
              choose2(id2);
              pick("");
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          Select,
          {
            label: "\u753B\u5E03",
            disabled: !boards?.length,
            empty: !projectId ? "\u8BF7\u5148\u9009\u9879\u76EE" : boards?.length ? "\u9009\u62E9\u753B\u5E03" : boards ? "\u6682\u65E0\u753B\u5E03" : error ? "\u8BFB\u53D6\u5931\u8D25" : "\u6B63\u5728\u8BFB\u53D6\u2026",
            items: boards?.map((c) => [c.id, c.title]) || [],
            value: canvasId,
            on: pick
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(ErrorText, { children: error }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Field, { label: "\u4EFB\u52A1\u8981\u6C42", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          "textarea",
          {
            value: goal,
            maxLength: 2e3,
            rows: 4,
            placeholder: "\u5982\uFF0C\u8BBE\u8BA1\u4E00\u5F20\u8BFE\u7A0B\u6D77\u62A5",
            onChange: (e) => edit(e.target.value)
          }
        ) }),
        incoming && /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "wb-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("small", { children: "\u5DF2\u4FDD\u7559\u539F\u8349\u7A3F" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            Btn,
            {
              run: () => {
                edit(incoming);
                offer(null);
              },
              children: "\u6539\u7528\u521A\u624D\u7684\u8981\u6C42"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("small", { children: "\u53EA\u586B\u5165\u753B\u5E03\u8349\u7A3F\uFF0C\u53D1\u9001\u540E\u624D\u6267\u884C\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "wb-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { primary: true, disabled: busy || !canvasId, run: () => perform(transfer), children: "\u5728\u753B\u5E03\u4E2D\u7EE7\u7EED" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { quiet: true, run: () => jump("wtt-creation-workbench"), children: "\u6253\u5F00\u5DE5\u4F5C\u53F0" })
        ] })
      ] })
    }
  );
}

// src/task-form.jsx
var import_jsx_runtime11 = require("react/jsx-runtime");
var locked = (mode) => ["require", "forbid"].includes(mode);
var choose = (items, id2) => items?.find((row) => row.id === id2);
var itemsOf = (rows, key = "name") => rows?.map((r) => [r.id, r[key]]) || [];
function Stock({ bot, call, initial, stock, select, jump, options, patch, quick, busy, perform }) {
  const [term, input] = (0, import_react11.useState)(quick ? initial.goal || "" : "");
  const [query, search] = (0, import_react11.useState)(term);
  const { value: results, error } = useLoad("query:" + query, () => call("stocks", { query }));
  const [snapshot, set] = (0, import_react11.useState)(null);
  const symbol = results?.databaseId === stock?.databaseId ? results?.symbols.find((r) => r.symbol === stock?.symbol) : null;
  const handled = (0, import_react11.useRef)(null);
  (0, import_react11.useEffect)(() => {
    if (!quick || !results || handled.current === results) return;
    handled.current = results;
    const term2 = query.trim().toLowerCase();
    const matches = results.symbols.filter(
      (r) => r.name === term2 || r.symbol.toLowerCase() === term2 || r.symbol.replace(/^[a-z]+/i, "") === term2
    );
    if (term2 && matches.length === 1)
      select({ symbol: matches[0].symbol, databaseId: results.databaseId });
  }, [quick, results, query, select]);
  async function view() {
    const quote = await call("quote", { ...botArgs(bot), ...stock, period: options.period });
    set(quote);
    jump("wtt-wanalysis", {
      symbol: quote.symbol,
      name: quote.name,
      period: quote.period,
      adjust: quote.adjust,
      databaseId: quote.databaseId
    });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
    Block,
    {
      title: "\u672C\u673A\u884C\u60C5",
      action: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { quiet: true, run: () => jump("wtt-wanalysis"), children: "\u80A1\u7968\u5206\u6790" }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "wb-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            import_dsh_client_ui_primitives3.Input,
            {
              className: "wb-grow",
              "aria-label": "\u8BC1\u5238\u540D\u79F0\u6216\u4EE3\u7801",
              maxLength: 80,
              placeholder: "\u8BC1\u5238\u540D\u79F0\u6216\u4EE3\u7801",
              value: term,
              onChange: (e) => input(e.target.value),
              onKeyDown: (e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) search(term);
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { run: () => search(term), children: "\u67E5\u627E" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(ErrorText, { children: error }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          Select,
          {
            label: "\u8BC1\u5238",
            value: symbol?.symbol,
            empty: results && !results.symbols.length ? "\u672C\u673A\u6CA1\u6709\u5339\u914D\u7684\u8BC1\u5238" : "\u9009\u62E9\u8BC1\u5238",
            items: results?.symbols.map((s) => [
              s.symbol,
              (s.favorite ? "\u2605 " : "") + s.name + " \xB7 " + s.symbol
            ]) || [],
            on: (v) => {
              select(v ? { symbol: v, databaseId: results.databaseId } : null);
              set(null);
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          Select,
          {
            label: bot.fixedPeriod ? "\u884C\u60C5\u5468\u671F \xB7 \u56FA\u5B9A" : "\u884C\u60C5\u5468\u671F",
            disabled: bot.fixedPeriod,
            value: options.period,
            items: periodOptions,
            on: (period) => {
              patch({ period });
              set(null);
            }
          }
        ),
        quick && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Btn, { primary: true, disabled: busy || !symbol, run: () => perform(view), children: [
          "\u67E5\u770B",
          options.period === "daily" ? "\u65E5\u7EBF" : "\u5468\u7EBF"
        ] }),
        snapshot && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "wb-result", children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("strong", { children: [
            snapshot.name,
            " \xB7 ",
            snapshot.symbol
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { children: [
            snapshot.asOf,
            " \xB7 \u6536 ",
            snapshot.bars.at(-1)?.close,
            " \xB7",
            " ",
            snapshot.adjust === "qfq" ? "\u524D\u590D\u6743" : "\u4E0D\u590D\u6743"
          ] })
        ] })
      ]
    }
  );
}
function Libraries({ data, bot, optional, setOptional, query, setQuery, reader }) {
  if (!bot.libraries.length) return reader ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { children: "\u8BF7\u5148\u5728\u300C\u673A\u5668\u4EBA\u300D\u7ED1\u5B9A\u8D44\u6599\u5E93" }) : null;
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Block, { title: "\u77E5\u8BC6\u5E93", children: [
    bot.libraries.map(({ id: id2, mode }) => {
      const lib = choose(data.libraries, id2);
      const title = (lib ? lib.name + " \xB7 " + lib.origin : "\u8D44\u6599\u5E93 #" + id2) + " \xB7 " + modes2[mode];
      return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_react11.default.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          Toggle,
          {
            label: title,
            value: mode !== "optional" || optional.includes(id2),
            lock: mode !== "optional",
            disabled: !lib?.enabled,
            on: () => setOptional(toggle(optional, id2))
          }
        ),
        !lib?.enabled && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(ErrorText, { children: "\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5\u6388\u6743\u6216\u8D44\u6599\u6765\u6E90" })
      ] }, id2);
    }),
    !reader && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u68C0\u7D22\u8BCD", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      import_dsh_client_ui_primitives3.Input,
      {
        placeholder: "\u7559\u7A7A\u4F7F\u7528\u4EFB\u52A1\u63CF\u8FF0",
        maxLength: 180,
        value: query,
        onChange: (e) => setQuery(e.target.value)
      }
    ) })
  ] });
}
function Form({
  data,
  call,
  bot,
  initial,
  token,
  local,
  perform,
  busy,
  jump,
  showJob,
  onBinding,
  manage
}) {
  const { binding, projects, courses, capabilities: capabilities2 } = data;
  const { kind } = bot;
  const exam = kind === "exam", lesson = kind === "lesson", reader = kind === "reader", analyst = kind === "analyst";
  const parent = initial.parent;
  const key = formKey(bot, kind, parent);
  const cached = local.forms.get(key);
  const oldDraft = initial.goal != null && cached?.token !== token ? null : cached;
  const prior = oldDraft && oldDraft.spaceRevision !== (binding.spaceRevision || 0) ? {
    goal: oldDraft.goal,
    query: oldDraft.query,
    options: oldDraft.options,
    count: oldDraft.count,
    pageCount: oldDraft.pageCount
  } : oldDraft;
  const [goal, setGoal] = (0, import_react11.useState)(prior?.goal ?? initial.goal ?? "");
  const [count, setCount] = (0, import_react11.useState)(prior?.count ?? initial.count ?? 10);
  const [pageCount, setPages] = (0, import_react11.useState)(prior?.pageCount ?? initial.pageCount ?? 5);
  const [query, setQuery] = (0, import_react11.useState)(prior?.query || "");
  const [optional, setOptional] = (0, import_react11.useState)(
    () => prior?.optional ?? (initial.once ? [] : bot.libraries.filter((l) => l.mode === "optional" && binding.libraries?.includes(l.id)).map((l) => l.id))
  );
  const [results, lookup] = (0, import_react11.useState)(null);
  const [options, setOptions] = (0, import_react11.useState)(
    () => prior?.options ?? effective(bot, initial.period && !bot.fixedPeriod ? { period: initial.period } : {})
  );
  const patch = (o) => setOptions({ ...options, ...o });
  const [target, setTarget] = (0, import_react11.useState)(
    () => initial.once || parent?.target || prior?.target || binding.canvas || (binding.projectId ? { projectId: binding.projectId } : null) || (projects.length === 1 ? { projectId: projects[0].id } : null)
  );
  const [source, setSource] = (0, import_react11.useState)(
    parent?.receipt.source || (prior ? prior.source : exam ? binding.source : null)
  );
  const [course, setCourse] = (0, import_react11.useState)(
    prior?.course || binding.course || (courses.length === 1 ? courses[0] : null)
  );
  const [read, setRead] = (0, import_react11.useState)(null);
  const [revise, setRevise] = (0, import_react11.useState)(initial.revise === true || prior?.revise === true);
  const [stock, setStock] = (0, import_react11.useState)(analyst && initial.goal ? null : prior?.stock || binding.stock);
  const [useStock, takeStock] = (0, import_react11.useState)(prior?.useStock === true);
  const [accepted, accept] = (0, import_react11.useState)(null);
  const [operation, newOperation] = (0, import_react11.useState)(null);
  (0, import_react11.useEffect)(() => {
    if (goal || query || initial.goal != null)
      local.forms.set(key, {
        token,
        spaceRevision: binding.spaceRevision || 0,
        goal,
        query,
        count,
        pageCount,
        target,
        source,
        revise,
        course,
        optional,
        options,
        stock,
        useStock
      });
    else local.forms.delete(key);
  }, [
    key,
    token,
    initial.goal,
    goal,
    query,
    count,
    pageCount,
    local,
    target,
    source,
    revise,
    course,
    optional,
    options,
    stock,
    useStock
  ]);
  const projectId = target?.projectId, canvasId = target?.canvasId;
  const canEdit = !reader && !analyst;
  const { value: canvases, error: projectError } = useLoad(
    canEdit && projectId && projectId + data.nonce,
    () => call("canvases", { projectId })
  );
  (0, import_react11.useEffect)(() => {
    if (canvases?.length === 1 && projectId && !canvasId && (!binding.spaceRevision || binding.projectId !== projectId))
      setTarget({ projectId, canvasId: canvases[0].id });
  }, [canvases, projectId, canvasId, binding.spaceRevision, binding.projectId]);
  const canRead = !initial.once && bot.rights.includes("source");
  const { value: cards, error: cardError } = useLoad(
    canRead && canvasId && JSON.stringify([projectId, canvasId, data.nonce]),
    () => call("cards", { target })
  );
  const card = cards?.find((c) => c.nodeId === source?.nodeId && c.cardId === source?.cardId);
  const version = card?.versions.find((v) => v.versionId === source?.versionId);
  const newer = version && card.headVersionId !== version.versionId;
  const model = bot.model || data.defaultModel;
  const missing = (keys) => keys.filter((k) => !capabilities2.find((c) => c.key === k)?.version).map((key2) => capabilities2.find((c) => c.key === key2)?.name);
  const absent = missing(
    analyst ? ["stock"] : reader ? ["knowledge"] : exam ? ["canvas", "exam"] : ["canvas", ...useStock ? ["stock"] : []]
  );
  const lastSpace = (0, import_react11.useRef)(binding.spaceRevision || 0);
  (0, import_react11.useEffect)(() => {
    if (lastSpace.current === (binding.spaceRevision || 0) || initial.once || parent) return;
    lastSpace.current = binding.spaceRevision || 0;
    setTarget(binding.canvas || (binding.projectId ? { projectId: binding.projectId } : null));
    setCourse(binding.course);
    setSource(null);
    setStock(null);
    takeStock(false);
    lookup(null);
    setRead(null);
    setRevise(false);
    setOptional(
      bot.libraries.filter((l) => l.mode === "optional" && binding.libraries?.includes(l.id)).map((l) => l.id)
    );
  }, [binding, initial.once, parent, bot]);
  const needSource = exam || revise || !!source;
  const issue = examScope(bot) || (exam && !canRead ? "\u672A\u83B7\u5F97\u8BFB\u53D6\u753B\u5E03\u5361\u7247\u7684\u6743\u9650" : exam && (!Number.isInteger(count) || count < 1 || count > 16) ? "\u6BCF\u6B21\u53EF\u51FA 1 \u81F3 16 \u9898" : lesson && (!Number.isInteger(pageCount) || pageCount < 2 || pageCount > 16) ? "\u6BCF\u4EFD\u8BFE\u4EF6\u53EF\u505A 2 \u81F3 16 \u9875" : "");
  const deferred = !needSource && !canvasId && !initial.once;
  const reason = issue || (!goal.trim() ? exam ? "\u586B\u5199\u547D\u9898\u8981\u6C42" : "\u586B\u5199\u4EFB\u52A1\u63CF\u8FF0" : !model?.model ? "\u8BF7\u914D\u7F6E DSH \u6587\u672C\u6A21\u578B" : !deferred && !choose(projects, projectId) ? "\u9009\u62E9\u521B\u4F5C\u9879\u76EE" : !deferred && !choose(canvases, canvasId) ? "\u9009\u62E9\u753B\u5E03" : exam && !choose(courses, course?.id) ? "\u9009\u62E9\u8003\u8BD5\u9879\u76EE" : needSource && !version ? "\u9009\u62E9\u539F\u7A3F\u548C\u7248\u672C" : newer && revise ? "\u4E0D\u80FD\u5728\u65E7\u7248\u672C\u4E0A\u8FFD\u52A0" : newer && accepted !== card.headVersionId ? "\u786E\u8BA4\u662F\u5426\u6CBF\u7528\u65E7\u7A3F" : useStock && !stock ? "\u9009\u62E9\u5F15\u7528\u7684\u8BC1\u5238" : !bot.rights.includes(exam ? "publish" : "write") ? "\u673A\u5668\u4EBA\u672A\u83B7\u5F97\u4EA4\u4ED8\u6743\u9650" : parent && exam && !bot.rights.includes("receive") ? "\u672A\u5141\u8BB8\u63A5\u6536\u59D4\u6258" : bot.libraries.some(
    (l) => (l.mode !== "optional" || optional.includes(l.id)) && !choose(data.libraries, l.id)?.enabled
  ) ? "\u68C0\u67E5\u8D44\u6599\u5E93\u6743\u9650" : "");
  const ready = !reason && !absent.length;
  const args = botArgs(bot);
  const resetSource = (ref) => {
    setSource(ref);
    accept(null);
    setRead(null);
    if (!ref) setRevise(false);
  };
  const selectTarget = (t) => {
    setTarget(t);
    resetSource(null);
  };
  async function bind() {
    const selection = {
      revision: binding.revision,
      canvas: canvasId ? target : null,
      source,
      ...exam ? { course } : {},
      ...useStock ? { stock: { ...stock, period: options.period } } : {}
    };
    const bound = await call("bind", { selection });
    onBinding(bound);
    return bound;
  }
  async function inspect() {
    const current = await bind();
    setRead(await call("read", { ...args, bindingRevision: current.revision }));
  }
  async function start() {
    const bound = initial.once ? binding : await bind();
    const id2 = operation || crypto.randomUUID();
    newOperation(id2);
    const row = await call("start", {
      id: id2,
      ...args,
      kind,
      confirmed: true,
      model,
      goal,
      query,
      optional,
      options,
      revise,
      pageCount,
      count,
      parentId: parent?.id,
      useSource: !!source,
      useStock,
      bindingRevision: bound.revision,
      previewOnly: deferred,
      once: initial.once ? target : void 0,
      acceptedHead: accepted
    });
    local.forms.delete(key);
    newOperation(null);
    showJob(row.id);
  }
  if (absent.length)
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(ErrorText, { children: [
      absent.join("\u3001"),
      " \u672A\u63D0\u4F9B\u6240\u9700\u80FD\u529B\uFF0C\u8BF7\u5148\u542F\u7528\u6216\u66F4\u65B0"
    ] });
  if (analyst)
    return bot.rights.includes("quote") ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      Stock,
      {
        ...{ bot, call, initial, stock, select: setStock, jump, options, patch, busy, perform },
        quick: true
      }
    ) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { children: "\u672A\u6388\u4E88\u884C\u60C5\u6743\u9650" });
  const libraries = /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Libraries, { ...{ bot, data, optional, setOptional, query, setQuery, reader } });
  if (reader)
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u68C0\u7D22\u539F\u6587", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        import_dsh_client_ui_primitives3.Input,
        {
          maxLength: 180,
          placeholder: "\u77E5\u8BC6\u5E93\u5173\u952E\u8BCD",
          value: goal,
          onChange: (e) => setGoal(e.target.value)
        }
      ) }),
      libraries,
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        Btn,
        {
          primary: true,
          disabled: busy || !goal.trim() || !bot.libraries.some((l) => l.mode !== "optional" || optional.includes(l.id)),
          run: () => perform(async () => {
            lookup(null);
            lookup(await call("lookup", { ...args, query: goal, optional }));
          }),
          children: "\u68C0\u7D22\u8D44\u6599\u5E93"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Lookup, { ...{ bot, jump, call, perform, workspace: data.workspace, items: results } })
    ] });
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: exam ? "\u547D\u9898\u8981\u6C42" : "\u4EFB\u52A1\u63CF\u8FF0", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      "textarea",
      {
        value: goal,
        maxLength: 2e3,
        rows: 3,
        onChange: (e) => setGoal(e.target.value),
        placeholder: lesson ? "\u8BFE\u7A0B\u4E3B\u9898\u3001\u5B66\u5458\u548C\u6559\u5B66\u76EE\u6807" : exam ? "\u5982\uFF1A\u68C0\u9A8C\u5B66\u5458\u80FD\u5426\u5728\u573A\u666F\u4E2D\u505A\u51FA\u5224\u65AD" : "\u5199\u4EC0\u4E48\uFF0C\u5199\u7ED9\u8C01\u770B"
      }
    ) }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
      Block,
      {
        title: exam ? "\u91C7\u7528\u7248\u672C" : initial.once ? "\u521B\u4F5C\u4F4D\u7F6E \xB7 \u4EC5\u672C\u6B21\u4F7F\u7528" : "\u521B\u4F5C\u4F4D\u7F6E",
        action: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { quiet: true, run: () => jump("wtt-creation-workbench", target?.canvasId ? target : null), children: "\u521B\u4F5C\u5DE5\u4F5C\u53F0" }),
        children: [
          parent ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { children: [
              parent.botName,
              " \xB7 ",
              parent.target.projectName,
              " / ",
              parent.target.title
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Source, { source, jump })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              Select,
              {
                label: "\u521B\u4F5C\u9879\u76EE",
                value: choose(projects, projectId)?.id,
                on: (projectId2) => selectTarget({ projectId: projectId2 }),
                empty: projects.length ? "\u9009\u62E9\u9879\u76EE" : "\u8BF7\u5728\u5DE5\u4F5C\u53F0\u521B\u5EFA\u9879\u76EE",
                items: projects.map((p) => [
                  p.id,
                  projects.some((x) => x.id !== p.id && x.name === p.name) ? p.name + " \xB7 " + p.path : p.name
                ])
              }
            ),
            projectId && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              Select,
              {
                label: "\u753B\u5E03",
                value: choose(canvases, canvasId)?.id,
                on: (canvasId2) => selectTarget({ projectId, canvasId: canvasId2 }),
                empty: canvases?.length === 0 ? "\u8BF7\u5148\u5728\u5DE5\u4F5C\u53F0\u5EFA\u753B\u5E03" : "\u9009\u62E9\u753B\u5E03",
                items: itemsOf(canvases, "title")
              }
            ),
            canvasId && canRead && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                Select,
                {
                  label: exam ? "\u547D\u9898\u539F\u7A3F" : "\u53C2\u8003\u5361\u7247",
                  empty: exam ? "\u6307\u5B9A\u539F\u7A3F" : "\u4E0D\u7528\u5361\u7247",
                  value: card?.nodeId,
                  items: cards?.map((c) => [c.nodeId, c.title + " \xB7 " + c.type]) || [],
                  on: (nodeId) => {
                    const c = cards.find((x) => x.nodeId === nodeId);
                    resetSource(
                      c ? {
                        projectId,
                        canvasId,
                        nodeId,
                        cardId: c.cardId,
                        versionId: c.headVersionId
                      } : null
                    );
                  }
                }
              ),
              card && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                Select,
                {
                  label: "\u91C7\u7528\u7248\u672C",
                  value: version?.versionId,
                  empty: !version ? "\u7248\u672C\u5DF2\u5931\u6548" : "",
                  items: card.versions.map((v) => [
                    v.versionId,
                    "V" + v.number + (v.versionId === card.headVersionId ? " \xB7 \u6700\u65B0" : "")
                  ]),
                  on: (versionId) => resetSource({ ...source, versionId, hash: void 0, sourceRef: void 0 })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(ErrorText, { children: projectError || cardError || (source && cards && !version ? "\u5F53\u524D\u539F\u7A3F\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9" : "") }),
          version && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "wb-actions", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Btn, { disabled: busy, run: () => perform(inspect), children: [
              "\u8BFB\u53D6 V",
              version.number,
              " \u539F\u7A3F"
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(DataPreview, { value: read }),
            newer && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              Toggle,
              {
                label: "\u5DF2\u6709\u66F4\u65B0\uFF0C\u4ECD\u91C7\u7528 V" + version.number,
                value: accepted === card.headVersionId,
                on: (ok) => accept(ok ? card.headVersionId : null)
              }
            ),
            !exam && card.type === (lesson ? "pptx" : "text") && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Toggle, { label: "\u5728\u539F\u5361\u8FFD\u52A0\u65B0\u7248\u672C", value: revise, on: setRevise, disabled: !!newer }),
            newer && revise && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(ErrorText, { children: "\u539F\u7A3F\u5DF2\u6709\u66F4\u65B0\uFF0C\u8BF7\u4ECE\u6700\u65B0\u7248\u672C\u4FEE\u8BA2" })
          ] })
        ]
      }
    ),
    exam ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
      Block,
      {
        title: "\u5199\u5165\u9898\u5E93",
        action: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { quiet: true, run: () => jump("wtt-course-exam"), children: "\u6253\u5F00\u9898\u5E93" }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            Select,
            {
              label: "\u8003\u8BD5\u9879\u76EE",
              items: itemsOf(courses),
              empty: courses.length ? "\u9009\u62E9\u8003\u8BD5\u9879\u76EE" : "\u8BF7\u5148\u5728\u9898\u5E93\u5EFA\u8003\u8BD5\u9879\u76EE",
              value: choose(courses, course?.id)?.id,
              on: (id2) => setCourse(choose(courses, id2))
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u9898\u6570", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            import_dsh_client_ui_primitives3.Input,
            {
              type: "number",
              min: 1,
              max: 16,
              value: count || "",
              onChange: (e) => setCount(Number(e.target.value))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            Toggle,
            {
              label: "\u4EC5\u51FA\u5355\u9009\u9898",
              lock: locked(bot.singleOnly),
              value: options.singleOnly,
              on: (singleOnly) => patch({ singleOnly })
            }
          )
        ]
      }
    ) : /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
      libraries,
      bot.rights.includes("quote") && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Toggle, { label: "\u5F15\u7528\u672C\u673A\u884C\u60C5", value: useStock, on: takeStock }),
        useStock && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          Stock,
          {
            ...{
              bot,
              call,
              initial,
              stock,
              select: setStock,
              jump,
              options,
              patch,
              busy,
              perform
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Block, { title: "\u4EA4\u4ED8\u8BBE\u7F6E", children: [
        lesson && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            Select,
            {
              label: bot.fixedTemplate ? "\u6A21\u677F \xB7 \u56FA\u5B9A" : "\u6A21\u677F",
              items: itemsOf(templates),
              value: options.template,
              disabled: bot.fixedTemplate,
              on: (template) => patch({ template })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u9875\u6570", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            import_dsh_client_ui_primitives3.Input,
            {
              type: "number",
              min: 2,
              max: 16,
              value: pageCount || "",
              onChange: (e) => setPages(Number(e.target.value))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Toggle, { label: "\u53EF\u7F16\u8F91 PPTX", value: true, lock: true }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            Toggle,
            {
              label: "\u8BB2\u5E08\u5907\u6CE8",
              value: options.notes,
              lock: locked(bot.notes),
              on: (notes) => patch({ notes })
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          Toggle,
          {
            label: lesson ? "\u9010\u9875\u6807\u660E\u51FA\u5904" : "\u6807\u660E\u51FA\u5904",
            value: options.cite,
            lock: locked(bot.cite) || bot.libraries.some((l) => l.mode === "cite"),
            on: (cite) => patch({ cite })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "wb-summary", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(ErrorText, { children: issue }),
      bot.rights.includes("memory") && bot.memory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("small", { children: [
        "\u504F\u597D \xB7 ",
        bot.memory.map((k) => memoryScopes[k]).join("\u3001")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("small", { children: [
        "\u6A21\u578B \xB7 ",
        modelLabel(model)
      ] }),
      !bot.rights.includes(exam ? "publish" : "write") && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(ErrorText, { children: "\u673A\u5668\u4EBA\u672A\u83B7\u5F97\u4EA4\u4ED8\u6743\u9650" }),
      parent && exam && !bot.rights.includes("receive") && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(ErrorText, { children: "\u672A\u5141\u8BB8\u63A5\u6536\u59D4\u6258" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "wb-actions wb-foot", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { primary: true, disabled: busy || !ready, run: () => perform(start), children: exam ? "\u751F\u6210 " + count + " \u9898\u9884\u89C8" : "\u751F\u6210\u9884\u89C8" }),
      reason && !issue && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("small", { role: "status", children: reason }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { className: "wb-right", quiet: true, run: () => manage(bot.id), children: "\u7BA1\u7406\u673A\u5668\u4EBA" })
    ] })
  ] });
}
var formKey = (bot, kind, parent) => [bot.id, bot.revision, kind, parent?.id || ""].join("#");
function NewTask(props) {
  const { data, initial, manage } = props;
  const [token] = (0, import_react11.useState)(() => Symbol());
  const active = data.profiles.filter(
    (p) => p.enabled && taskKinds(p).length && (!initial.parent || taskKinds(p).includes(initial.kind))
  );
  const [id2, select] = (0, import_react11.useState)(
    () => initial.botId || (initial.kind ? active.find((p) => taskKinds(p).includes(initial.kind))?.id : null)
  );
  (0, import_react11.useEffect)(() => {
    if (id2) props.local.botId = id2;
  }, [id2, props.local]);
  const bot = choose(active, id2);
  const choices = taskKinds(bot);
  const [action2, changeAction] = (0, import_react11.useState)(initial.kind);
  const kind = choices.includes(action2) ? action2 : choices[0];
  if (initial.workbench) return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(WorkbenchTask, { ...props }, data.binding.spaceRevision || 0);
  if (!id2 && !initial.kind)
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
      Block,
      {
        title: "\u65B0\u5EFA\u4EFB\u52A1",
        action: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { quiet: true, run: () => manage(), children: "\u7BA1\u7406\u673A\u5668\u4EBA" }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "wb-launch", children: [
            active.map((p) => {
              const icon = {
                writer: "wtt-creation-workbench",
                lesson: "slides",
                exam: "wtt-course-exam",
                reader: "wtt-knowledge",
                analyst: "wtt-wanalysis"
              }[p.kind];
              const draftKind = taskKinds(p).find((k) => {
                const row = props.local.forms.get(formKey(p, k));
                return row?.goal || row?.query;
              });
              const draft = draftKind && props.local.forms.get(formKey(p, draftKind));
              const action3 = p.kind === "custom" ? taskKinds(p).map((k) => actionNames[k]).join(" \xB7 ") : {
                writer: "\u5199\u6587\u7AE0\u6216\u8BB2\u7A3F",
                lesson: "\u5236\u4F5C\u8BFE\u4EF6",
                exam: "\u4ECE\u539F\u7A3F\u51FA\u9898",
                reader: "\u67E5\u627E\u539F\u6587",
                analyst: "\u67E5\u770B\u672C\u673A\u884C\u60C5"
              }[p.kind];
              return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    changeAction(draftKind);
                    select(p.id);
                  },
                  children: [
                    p.kind === "custom" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Face, { bot: p, size: 34 }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "wb-icon", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Glyph, { name: icon, size: 19 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("strong", { children: p.name }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("small", { children: draft ? "\u8349\u7A3F \xB7 " + (draft.goal || draft.query) : action3 })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Glyph, { name: "next" })
                  ]
                },
                p.id
              );
            }),
            data.capabilities.some(
              (c) => c.key === "canvas" && c.view?.includes("assistantDraft")
            ) && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("button", { type: "button", onClick: () => props.onNew({ workbench: true }), children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "wb-icon", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Glyph, { name: "wtt-creation-workbench", size: 19 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("strong", { children: "\u5728\u753B\u5E03\u8D77\u8349" }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("small", { children: props.local.workbench?.goal ? "\u8349\u7A3F \xB7 " + props.local.workbench.goal : "\u6D77\u62A5\u3001\u89C6\u9891\u548C\u9879\u76EE\u4EFB\u52A1" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Glyph, { name: "next" })
            ] })
          ] }),
          !active.length && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { children: "\u8BF7\u5148\u542F\u7528\u4E00\u4E2A\u673A\u5668\u4EBA" })
        ]
      }
    );
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Block, { title: initial.parent ? "\u4EA4\u63A5\u4EFB\u52A1" : void 0, children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        Select,
        {
          label: "\u6267\u884C\u673A\u5668\u4EBA",
          items: active.map((p) => [p.id, p.name]),
          value: bot?.id,
          empty: !bot ? "\u9009\u62E9\u673A\u5668\u4EBA" : "",
          on: (next) => {
            select(next);
            changeAction(initial.kind);
          }
        }
      ),
      bot?.kind === "custom" && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        Select,
        {
          label: "\u4EFB\u52A1\u7C7B\u578B",
          items: choices.map((k) => [k, actionNames[k]]),
          value: kind,
          disabled: !!initial.parent || choices.length === 1,
          on: changeAction
        }
      )
    ] }),
    bot ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      Form,
      {
        ...props,
        token,
        bot: forTask(bot, kind)
      },
      formKey(bot, kind, initial.parent)
    ) : /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "wb-actions", children: [
      id2 && choose(data.profiles, id2)?.kind === "custom" ? "\u6B64\u673A\u5668\u4EBA\u5C1A\u672A\u83B7\u5F97\u4EFB\u52A1\u6743\u9650" : "\u8BF7\u542F\u7528\u5BF9\u5E94\u673A\u5668\u4EBA",
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { run: () => manage(id2), children: "\u7BA1\u7406\u673A\u5668\u4EBA" })
    ] })
  ] });
}

// src/delivery-files.jsx
var import_react12 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives7 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime12 = require("react/jsx-runtime");
function download(file) {
  const data = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
  const link = document.createElement("a");
  link.download = file.name;
  link.href = URL.createObjectURL(new Blob([data], { type: "application/octet-stream" }));
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 6e4);
  }
}
function DeliveryFiles({ files }) {
  if (!files?.length) return null;
  const bundle = files.at(-1);
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "wt-files", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_dsh_client_ui_primitives7.Button, { size: "sm", variant: "primary", onClick: () => download(bundle), children: [
      "\u4E0B\u8F7D",
      bundle.name
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("details", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("summary", { children: [
        "\u5355\u72EC\u4E0B\u8F7D \xB7 ",
        files.length - 1,
        " \u4E2A\u6587\u4EF6"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { children: files.slice(0, -1).map((f) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("button", { type: "button", onClick: () => download(f), children: [
        f.name.endsWith(".svg") && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("img", { alt: "", src: "data:image/svg+xml;base64," + f.data }),
        f.name
      ] }, f.name)) })
    ] })
  ] });
}

// src/turn-task.jsx
var import_react13 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives8 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime13 = require("react/jsx-runtime");
var labels = {
  generating: "\u751F\u6210\u4E2D",
  publishing: "\u6B63\u5728\u5199\u5165",
  review: "\u9884\u89C8\u5C31\u7EEA",
  failed: "\u9700\u8981\u5904\u7406",
  interrupted: "\u5DF2\u4E2D\u65AD",
  cancelled: "\u5DF2\u53D6\u6D88",
  completed: "\u5DF2\u4EA4\u4ED8",
  blocked: "\u672A\u5F00\u59CB"
};
function deliveryStatus(job) {
  if (job.chatDelivered) return job.groupOwner ? "\u5DF2\u4EA4\u4ED8\u5230\u7FA4\u804A" : "\u5DF2\u4EA4\u4ED8\u5230\u5BF9\u8BDD";
  if (job.phase !== "review") return;
  if (job.project?.projects) return "\u5F85\u9009\u9879\u76EE";
  if (job.project?.boards) return "\u5F85\u9009\u753B\u5E03";
  if (job.chatOnly && !job.groupOwner || job.outputs)
    return job.chatReadOnly || job.readOnly ? "\u4EC5\u9884\u89C8" : "\u5F85\u786E\u8BA4\u4EA4\u4ED8";
}
function TaskProcess({ fold, children }) {
  if (!fold) return children;
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("details", { className: "wt-process", children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("summary", { children: "\u6267\u884C\u8FC7\u7A0B" }),
    children
  ] });
}
function Step({ done, title, detail, run }) {
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("button", { className: "wt-step", type: "button", disabled: !run, onClick: run, children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { "data-done": !!done, children: done ? "\u2713" : "\xB7" }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { children: [
      title,
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { children: detail })
    ] }),
    run && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Glyph, { name: "next", size: 14 })
  ] });
}
var kinds2 = { script: "\u5267\u672C", storyboard: "\u5206\u955C", video_prompt: "\u89C6\u9891\u63D0\u793A\u8BCD", assets: "\u8D44\u4EA7\u5361" };
function range(items) {
  const consecutive = items.length > 1 && items.every((n, i) => !i || items[i - 1] === n - 1);
  return "\u7B2C " + (consecutive ? items[0] + "\u2013" + items.at(-1) : items.join("\u3001")) + " \u6761";
}
function NumberedProgress({ steps, visit, busy, blocked }) {
  const grouped = Array.from(new Set(steps.map((s) => s.outputKind)));
  return grouped.map((kind) => {
    const list = steps.filter((s) => s.outputKind === kind);
    const done = list.reduce((n, s) => n + (s.verified?.length || 0), 0);
    const all = list.reduce((n, s) => n + s.items.length, 0);
    const pending = list.find((s) => s.state !== "done");
    return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("section", { className: "wt-batches", "aria-label": kinds2[kind], children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("b", { children: kinds2[kind] }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { children: [
          "\u5DF2\u6838\u5BF9 ",
          done,
          "/",
          all,
          " \u6761"
        ] })
      ] }),
      list.flatMap(
        (s) => s.outputs.map((o) => {
          const items = o.items?.length ? range(o.items) : "\u6838\u5BF9\u539F\u7A3F";
          return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
            import_dsh_client_ui_primitives8.Button,
            {
              variant: "outline",
              size: "sm",
              disabled: busy || !!blocked,
              "aria-label": kinds2[kind] + " \xB7 " + items + " \xB7 V" + o.number,
              title: s.worker + " \xB7 " + s.title,
              onClick: () => visit(o),
              children: [
                items,
                " \xB7 V",
                o.number
              ]
            },
            o.versionId
          );
        })
      ),
      pending && !pending.canFill && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
        pending.worker,
        " \xB7",
        " ",
        pending.state === "working" ? "\u6B63\u5728\u521B\u4F5C" : pending.state === "checking" ? "\u6838\u9A8C\u4E2D" : pending.state === "blocked" || pending.interaction ? "\u9700\u5904\u7406" : "\u5F85\u6267\u884C",
        " ",
        "\xB7 ",
        range(pending.items)
      ] })
    ] }, kind);
  });
}
var markdownLabels = { code: { copyLabel: "\u590D\u5236\u4EE3\u7801", copiedLabel: "\u5DF2\u590D\u5236" }, footnotes: "\u6CE8\u91CA" };
function DelegatedResult({ job, api: api2, sessionId, onPreview }) {
  const [result, setResult] = (0, import_react13.useState)(null);
  const [copied, setCopied] = (0, import_react13.useState)(false);
  const [expanded, expand] = (0, import_react13.useState)(false);
  const [long, measure] = (0, import_react13.useState)(false);
  const body = import_react13.default.useRef(null);
  const inChat = job.chatOnly && !job.groupOwner || !!job.outputs;
  import_react13.default.useLayoutEffect(() => {
    const el = body.current;
    if (!inChat || !el || expanded) return;
    const check = () => measure(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [inChat, result, expanded]);
  import_react13.default.useEffect(() => {
    const abort = new AbortController();
    onPreview?.(null);
    const read = () => api2("job", { sessionId, id: job.id }, abort.signal).then((detail) => {
      if (abort.signal.aborted) return;
      setResult(detail.blocked ? { error: detail.blocked } : detail.draft);
      if (detail.phase === "review" && !detail.blocked && !detail.readOnly && !detail.chatReadOnly && detail.draft?.markdown)
        onPreview?.(detail.revision);
    }).catch((e) => {
      if (!abort.signal.aborted) setResult({ error: e.message });
    });
    read();
    return () => abort.abort();
  }, [api2, sessionId, job.id, job.revision, onPreview]);
  if (result?.error) return /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { role: "alert", children: result.error });
  if (!result?.markdown) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("section", { className: "wt-result", "data-chat": inChat || void 0, "aria-label": "\u59D4\u6258\u6210\u679C", children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { ref: body, className: inChat && !expanded ? "wt-text-preview" : void 0, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
      import_dsh_client_ui_primitives8.MarkdownText,
      {
        labels: markdownLabels,
        streaming: false,
        omitHtml: true,
        text: result.markdown.replace(/!\[/g, "[")
      }
    ) }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(DeliveryFiles, { files: result.files }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: inChat ? "wt-actions" : void 0, children: [
      inChat && (long || expanded) && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        import_dsh_client_ui_primitives8.Button,
        {
          size: "sm",
          variant: "outline",
          "aria-expanded": expanded,
          onClick: () => expand(!expanded),
          children: expanded ? "\u6536\u8D77\u5168\u6587" : "\u5C55\u5F00\u5168\u6587"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        import_dsh_client_ui_primitives8.Button,
        {
          size: "sm",
          variant: "outline",
          onClick: async () => {
            try {
              await navigator.clipboard.writeText(result.markdown);
              setCopied("\u5DF2\u590D\u5236");
            } catch {
              setCopied("\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u9009\u4E2D\u6B63\u6587\u590D\u5236");
            }
          },
          children: copied || "\u590D\u5236\u5168\u6587"
        }
      )
    ] })
  ] });
}
function TurnTask({ job, open, api: api2, sessionId, reload }) {
  const [error, fail] = (0, import_react13.useState)("");
  const [busy, lock] = (0, import_react13.useState)(false);
  const [previewRevision, ready] = (0, import_react13.useState)(null);
  const owner = job.groupOwner || "\u5C0F\u74E6";
  const chatOnly = job.chatOnly && !job.groupOwner || !!job.outputs;
  function refresh() {
    window.dispatchEvent(new CustomEvent("wtt-task-updated", { detail: { sessionId, id: job.id } }));
    return reload();
  }
  if (job.clarification)
    return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("article", { className: "wt-turn-task", "aria-label": owner + "\u4EFB\u52A1\u8FDB\u5EA6", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("b", { children: owner }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: job.error }),
      job.resumeText && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "wt-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
          import_dsh_client_ui_primitives8.Button,
          {
            variant: "primary",
            disabled: busy,
            onClick: async () => {
              if (busy) return;
              lock(true);
              fail("");
              try {
                await api2("brief.resume", { sessionId, id: job.id, confirmed: true });
                await refresh();
              } catch (e) {
                fail(e.message);
              } finally {
                lock(false);
              }
            },
            children: busy ? "\u6B63\u5728\u63A5\u7EED" : "\u5728\u5BF9\u8BDD\u4E2D\u7EE7\u7EED\u521B\u4F5C"
          }
        ),
        error && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { role: "alert", children: error })
      ] })
    ] });
  if (job.project)
    return /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
      ProjectCard,
      {
        job,
        open,
        call: (action2, data) => api2(action2, { ...data, sessionId }),
        reload: refresh
      }
    );
  const { child, follow, phase } = job;
  const done = phase === "completed";
  const target = child || job;
  const label2 = job.outputs ? job.delegated === "outline" ? "\u8BFE\u7A0B\u8D44\u6599" : "\u56FE\u6587\u7A3F" : job.delegated === "outline" ? "\u5927\u7EB2" : job.kind === "writer" ? "\u6587\u7A3F" : "\u8BFE\u4EF6";
  const showResult = (job.delegated || job.chatDelivered || chatOnly) && job.kind === "writer" && (done || phase === "review");
  const details = (item) => open(taskPanel, { view: "history", jobId: item.id });
  async function change(action2) {
    if (busy) return;
    lock(true);
    fail("");
    try {
      await api2(action2, {
        sessionId,
        id: job.id,
        ...["approve", "retry"].includes(action2) && { revision: job.revision, confirmed: true }
      });
      await refresh();
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  async function visit() {
    lock(true);
    fail("");
    try {
      const result = await api2("job", { id: job.id, sessionId });
      if (!result.receipt?.source || result.blocked)
        throw Error(result.blocked || "\u65E0\u6CD5\u6838\u5B9E\u539F\u59CB\u4EA4\u4ED8\uFF0C\u8BF7\u6253\u5F00\u4EFB\u52A1\u8BB0\u5F55");
      open("wtt-creation-workbench", result.receipt.source);
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  const problem = error || target.error || follow?.error;
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("article", { className: "wt-turn-task", "aria-label": owner + "\u4EFB\u52A1\u8FDB\u5EA6", "data-state": target.phase, children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "wt-plan-heading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("b", { children: job.groupOwner ? owner + " \xB7 " + (follow ? "\u8BFE\u4EF6\u4E0E\u7EC3\u4E60" : (job.amended ? "\u4FEE\u8BA2" : "") + label2) : phase === "blocked" ? "\u5C0F\u74E6" : follow ? "\u8BFE\u4EF6\u4E0E\u7EC3\u4E60" : job.delegated || chatOnly ? "\u5C0F\u74E6 \xB7 " + (job.amended ? "\u4FEE\u8BA2" : "") + label2 : label2 + "\u5236\u4F5C" }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { role: "status", children: deliveryStatus(job) || (job.paused ? "\u5DF2\u8BF7\u6C42\u6682\u505C\uFF0C\u5F53\u524D\u6B65\u9AA4\u7ED3\u675F\u540E\u751F\u6548" : done && follow && !child ? job.busy ? "\u6B63\u5728\u4EA4\u63A5" : "\u5F85\u63A5\u7EED" : child?.phase === "review" ? "\u5F85\u786E\u8BA4\u5165\u5E93" : labels[target.phase]) })
    ] }),
    job.outputs && !done && phase !== "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
      job.outputs.filter((s) => s.done).length,
      " / ",
      job.outputs.length,
      " \xB7 ",
      job.step
    ] }),
    job.diagnosis && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { children: job.diagnosis }),
    job.groupOwner && !showResult && job.outputTitle && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("strong", { children: job.outputTitle }),
    showResult && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
      DelegatedResult,
      {
        job,
        api: api2,
        sessionId,
        onPreview: chatOnly && phase === "review" ? ready : void 0
      }
    ),
    job.memoryIssue && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { role: "alert", children: job.memoryIssue }),
    phase !== "blocked" && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(TaskProcess, { fold: job.groupOwner || chatOnly, children: [
      job.checklist?.map((name2) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        Step,
        {
          done: done || phase === "review",
          title: name2,
          run: () => details(job)
        },
        name2
      )),
      job.outputs?.map((s) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Step, { done: s.done, title: s.label, run: () => details(job) }, s.label)),
      !!job.rounds?.length && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
        job.rounds.length,
        " / 8 \u8F6E \xB7 ",
        job.checked ? "\u5185\u5BB9\u6838\u9A8C\u901A\u8FC7" : job.rounds.at(-1)
      ] }),
      (job.groupOwner || chatOnly) && !!job.usedSkills?.length && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
        "\u5DF2\u52A0\u8F7D\u6280\u80FD \xB7 ",
        job.usedSkills.join("\u3001")
      ] }),
      job.library && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        Step,
        {
          done: job.sources > 0,
          title: "\u67E5\u627E\u8D44\u6599",
          detail: job.sources ? job.sources + " \u6761\u4F9D\u636E \xB7 \u77E5\u8BC6\u5E93" : "\u4EC5\u68C0\u7D22\u5DF2\u6388\u6743\u8D44\u6599",
          run: () => details(job)
        }
      ),
      job.stock && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        Step,
        {
          done: done || job.pendingWrite,
          title: "\u8BFB\u53D6\u884C\u60C5",
          detail: job.stock + " \xB7 \u80A1\u7968\u5206\u6790",
          run: () => details(job)
        }
      ),
      job.stages.map((s) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        Step,
        {
          title: s.step,
          done: s.done,
          detail: s.name || "\u7B49\u5F85\u5206\u5DE5",
          run: () => details(job)
        },
        s.step
      )),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        Step,
        {
          done: done || job.phase === "review",
          title: job.chatDelivered ? "\u5B8C\u6210" + label2 : showResult ? chatOnly ? "\u6B63\u6587\u9884\u89C8" : done ? "\u5DF2\u6838\u5BF9\u5E76\u65B0\u5EFA\u753B\u5E03\u5361\u7247" : "\u6B63\u6587\u5DF2\u5C31\u7EEA\uFF0C\u672A\u5199\u5165\u753B\u5E03" : "\u5236\u4F5C" + label2 + (job.pageCount ? " \xB7 " + job.pageCount + " \u9875" : ""),
          detail: [
            job.botName,
            done ? job.number && "V" + job.number : job.step,
            !job.chatDelivered && !chatOnly && (job.destination || phase === "review" && "\u4EC5\u751F\u6210\u9884\u89C8")
          ].filter(Boolean).join(" \xB7 "),
          run: () => details(job)
        }
      ),
      job.ownerApproved && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Step, { done: true, title: "\u9A8C\u6536\u901A\u8FC7", detail: job.groupOwner, run: () => details(job) }),
      follow && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        Step,
        {
          done: child?.phase === "review" || child?.phase === "completed",
          title: "\u6309\u8BFE\u4EF6\u51FA\u9898 \xB7 " + follow.count + " \u9898",
          detail: child ? ["\u547D\u9898\u52A9\u624B", "V" + child.number, follow.course, child.step].filter(Boolean).join(" \xB7 ") : done ? "\u91C7\u7528\u5DF2\u4EA4\u4ED8\u7684\u8BFE\u4EF6\u7248\u672C" : "\u7B49\u5F85\u8BFE\u4EF6\u5199\u5165\u753B\u5E03\uFF0C\u53D6\u5F97\u539F\u6587\u7248\u672C",
          run: child ? () => details(child) : void 0
        }
      ),
      !job.chatDelivered && !chatOnly && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("details", { className: "wt-reason", children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("summary", { children: "\u9009\u7528\u4F9D\u636E" }),
        job.library && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: "\u53EA\u67E5\u8BFE\u4EF6\u673A\u5668\u4EBA\u5DF2\u6388\u6743\u7684\u8D44\u6599\u5E93\uFF0C\u5F15\u7528\u53EF\u5728\u8BFE\u4EF6\u8BE6\u60C5\u4E2D\u6838\u5BF9\u3002" }),
        job.stock && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: "\u4F7F\u7528\u5F53\u524D\u9009\u62E9\u7684\u672C\u5730\u884C\u60C5\u5FEB\u7167\u3002\u4EA4\u6613\u65E5\u4E0E\u5468\u671F\u89C1\u4EFB\u52A1\u8BE6\u60C5\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("p", { children: [
          job.kind === "lesson" ? "\u5DE5\u4F5C\u53F0\u751F\u6210\u53EF\u7F16\u8F91 PPT\u3002" : "\u5DE5\u4F5C\u53F0\u63A5\u6536\u6587\u7A3F\u3002",
          job.auto ? "\u6309\u5F53\u524D\u9879\u76EE\u5DF2\u6709\u6388\u6743\u65B0\u5EFA\u753B\u5E03\u5361\u7247\u3002" : "\u786E\u8BA4\u4EA4\u4ED8\u524D\uFF0C\u5185\u5BB9\u7559\u5728\u9884\u89C8\u3002"
        ] }),
        job.follow && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: "\u547D\u9898\u52A9\u624B\u53EA\u8BFB\u5DF2\u4EA4\u4ED8\u7684\u8BFE\u4EF6\u7248\u672C\uFF0C\u5165\u5E93\u524D\u53EF\u9010\u9898\u67E5\u770B\u539F\u6587\u3002" })
      ] })
    ] }),
    problem && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { role: "alert", children: problem }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "wt-step-actions", children: phase === "blocked" ? job.clarification ? null : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", onClick: () => open(taskPanel, { view: "manage" }), children: "\u673A\u5668\u4EBA\u7BA1\u7406" }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
      phase === "failed" && (job.resumeFiles || job.remoteRepair) && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", variant: "primary", disabled: busy, onClick: () => change("retry"), children: job.resumeFiles ? "\u7EE7\u7EED\u5236\u4F5C\u9644\u4EF6" : "\u786E\u8BA4\u7528\u91CF\u5E76\u8FD4\u4FEE\u4E00\u6B21" }),
      phase === "generating" && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        import_dsh_client_ui_primitives8.Button,
        {
          size: "sm",
          disabled: busy,
          onClick: () => change(job.paused ? "resume" : "pause"),
          children: job.paused ? "\u7EE7\u7EED" : "\u6682\u505C\u540E\u7EED\u6B65\u9AA4"
        }
      ),
      chatOnly && phase === "review" && !job.chatReadOnly && !job.readOnly && !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
        import_dsh_client_ui_primitives8.Button,
        {
          size: "sm",
          variant: "primary",
          disabled: busy || previewRevision !== job.revision,
          onClick: () => change("approve"),
          children: "\u786E\u8BA4\u4EA4\u4ED8\u5230\u5BF9\u8BDD"
        }
      ),
      done && !job.chatDelivered && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", disabled: busy, onClick: visit, children: "\u5728\u753B\u5E03\u4E2D\u67E5\u770B" }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", variant: "outline", onClick: () => details(target), children: child ? child.phase === "completed" ? "\u67E5\u770B\u8BD5\u5377" : child.phase === "review" ? "\u67E5\u770B\u9898\u76EE" : "\u547D\u9898\u8FDB\u5EA6" : done && follow && !job.busy ? "\u67E5\u770B\u8BFE\u4EF6\u4E0E\u51FA\u9898\u9009\u9879" : phase === "review" && !chatOnly ? "\u67E5\u770B\u9884\u89C8" : job.busy ? "\u8FDB\u5EA6\u4E0E\u53D6\u6D88" : "\u4EFB\u52A1\u8BE6\u60C5" })
    ] }) })
  ] });
}
function PlanProblem({ job, back, busy, error, open, retry }) {
  const [note, setNote] = (0, import_react13.useState)(job.supplement || "");
  const step = job.error?.match(/^第 ?\d+ ?步/)?.[0];
  const legacy = job.error?.includes("\u672A\u59D4\u6258\u7684\u91CD\u5199\u3001\u5A92\u4F53\u6216\u5916\u90E8\u64CD\u4F5C");
  const scope = job.project.required?.join("\u3001");
  const [goal, background] = (job.goal || "").split(/\n同群题材背景（[^\n]*）\n/);
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
    "article",
    {
      className: "wt-turn-task wt-plan-problem",
      "aria-label": (job.groupOwner || "\u5C0F\u74E6") + "\u4EFB\u52A1\u8FDB\u5EA6",
      "data-state": back ? void 0 : "failed",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "wt-plan-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("b", { children: [
            job.groupOwner && job.groupOwner + " \xB7 ",
            step ? step + "\u8D85\u51FA\u59D4\u6258\u8303\u56F4" : "\u8BA1\u5212\u9700\u8981\u8C03\u6574"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { role: "status", children: "\u753B\u5E03\u672A\u6539\u52A8" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { children: job.destination }),
        back && !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("h4", { children: "\u539F\u59CB\u59D4\u6258" }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: goal }),
          background && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("summary", { children: "\u672C\u6B21\u5F15\u7528\u7684\u7FA4\u804A\u80CC\u666F" }),
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: background })
          ] }),
          scope && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
            "\u4EA4\u4ED8\u5185\u5BB9 \xB7 ",
            scope
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: legacy ? back ? "\u65E7\u4EFB\u52A1\u672A\u4FDD\u7559\u8FD9\u4E00\u6B65\u7684\u539F\u6587\u3002\u7CFB\u7EDF\u5F53\u65F6\u5224\u5B9A\u53EF\u80FD\u6D89\u53CA\u91CD\u5199\u3001\u5236\u4F5C\u7D20\u6750\u6216\u5916\u90E8\u64CD\u4F5C\uFF0C\u65E0\u6CD5\u786E\u8BA4\u5177\u4F53\u662F\u54EA\u4E00\u9879\u3002" : "\u5DE5\u4F5C\u53F0\u5C1A\u672A\u63A5\u5355\u3002\u53EF\u6309\u539F\u8981\u6C42\u4FEE\u6B63\uFF0C\u6216\u70B9\u300C\u67E5\u770B\u539F\u56E0\u300D\u8865\u5145\u8981\u6C42\u3002" : job.error }),
        !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
          back && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { children: [
            "\u8865\u5145\u8981\u6C42\uFF08\u53EF\u9009\uFF09",
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
              "textarea",
              {
                rows: 3,
                maxLength: 500,
                value: note,
                disabled: busy,
                placeholder: "\u4F8B\u5982\uFF0C\u5206\u955C\u53EA\u5F15\u7528\u672C\u8F6E\u5267\u672C\uFF0C\u89C6\u9891\u53EA\u5199\u63D0\u793A\u8BCD",
                onChange: (e) => setNote(e.target.value)
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { children: job.project.preview ? "\u4EC5\u751F\u6210\u8BA1\u5212\u9884\u89C8\uFF0C\u4E0D\u4F1A\u6267\u884C\u3002" : "\u5148\u770B\u4FEE\u6B63\u540E\u7684\u8BA1\u5212\uFF0C\u786E\u8BA4\u540E\u518D\u6267\u884C\u3002" })
        ] }),
        (error || job.blocked) && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { role: "alert", children: error || job.blocked }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "wt-step-actions", children: [
          !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            import_dsh_client_ui_primitives8.Button,
            {
              size: "sm",
              variant: "primary",
              disabled: busy,
              onClick: () => retry(back ? note : void 0),
              children: "\u4FEE\u6B63\u5E76\u9884\u89C8\u8BA1\u5212"
            }
          ),
          back ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", onClick: back, children: "\u8FD4\u56DE\u4EFB\u52A1\u8BB0\u5F55" }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            import_dsh_client_ui_primitives8.Button,
            {
              size: "sm",
              variant: "outline",
              onClick: () => open(taskPanel, { view: "history", jobId: job.id }),
              children: "\u67E5\u770B\u539F\u56E0"
            }
          )
        ] })
      ]
    }
  );
}
function ProjectCard({ job, open, call, reload, back }) {
  const [error, fail] = (0, import_react13.useState)("");
  const [busy, lock] = (0, import_react13.useState)(false);
  const [stop, ask2] = (0, import_react13.useState)(false);
  const { project, id: id2, revision: revision2, phase } = job;
  const numbered = !back && phase !== "review" && project.steps.length >= 3 && project.steps.every((s) => kinds2[s.outputKind] && s.items?.length);
  const fold = job.groupOwner && !back;
  const inProcess = (step) => fold && !numbered && phase !== "review" && !step.outputs.length && !step.interaction && !step.canFill && step.state !== "blocked";
  const paused = project.state === "paused";
  async function doAction(action2, output, sourceJob, supplement) {
    if (busy) return;
    lock(true);
    fail("");
    try {
      const current = await call(action2, {
        id: id2,
        revision: revision2,
        confirmed: true,
        ...sourceJob && { sourceJob },
        ...supplement !== void 0 && { supplement },
        ...action2 === "project.canvas" && output
      });
      if (action2 === "job") {
        if (current.blocked || !current.target) throw Error(current.blocked || "\u8BF7\u6838\u5BF9\u76EE\u6807\u753B\u5E03");
        const found = output && current.project.steps.flatMap((s) => s.outputs).concat(current.project.inputs || []).find((o) => o.cardId === output.cardId && o.versionId === output.versionId);
        if (output && !found) throw Error("\u6210\u679C\u7248\u672C\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0");
        open("wtt-creation-workbench", { ...current.target, ...found });
      } else await reload();
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
      ask2(false);
    }
  }
  if (project.canReplan && project.code === "PLAN_SCOPE")
    return /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
      PlanProblem,
      {
        job,
        back,
        open,
        busy,
        error,
        retry: (value) => doAction("project.replan", void 0, void 0, value)
      },
      id2
    );
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
    "article",
    {
      className: "wt-turn-task",
      "aria-label": (job.groupOwner || "\u5C0F\u74E6") + "\u4EFB\u52A1\u8FDB\u5EA6",
      "data-state": back ? void 0 : phase,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "wt-plan-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("b", { children: [
            job.groupOwner && job.groupOwner + " \xB7 ",
            project.title || (job.groupOwner ? "\u521B\u4F5C\u5DE5\u4F5C\u53F0" : "\u5C0F\u5C0F\u74E6 \xB7 \u521B\u4F5C\u5DE5\u4F5C\u53F0")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { role: "status", "data-state": back ? phase : void 0, children: deliveryStatus(job) || (paused ? "\u5DF2\u6682\u505C" : phase === "review" ? project.choices ? "\u5F85\u9009\u539F\u7A3F" : "\u8BA1\u5212\u9884\u89C8" : phase === "generating" ? project.steps.some((s) => s.state === "blocked" || s.interaction) ? "\u5F85\u5904\u7406" : project.state ? "\u5DF2\u63A5\u5355" : project.sent ? "\u7B49\u5F85\u63A5\u5355" : "\u5DF2\u767B\u8BB0" : labels[phase]) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { children: [job.destination, job.step, job.sources > 0 && "\u5DF2\u68C0\u7D22 " + job.sources + " \u6761\u8D44\u6599"].filter(Boolean).join(" \xB7 ") }),
        back && job.supplement && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("p", { children: [
          "\u8865\u5145\u8981\u6C42 \xB7 ",
          job.supplement
        ] }),
        project.boards && !job.blocked && phase === "review" && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
          "div",
          {
            className: "wt-step-actions wt-target-list",
            role: "group",
            "aria-label": project.projects ? "\u9009\u62E9\u672C\u6B21\u4EA4\u4ED8\u9879\u76EE" : "\u9009\u62E9\u672C\u6B21\u4EA4\u4ED8\u753B\u5E03",
            children: [
              (project.projects || project.boards).map((item, i) => /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
                import_dsh_client_ui_primitives8.Button,
                {
                  variant: "outline",
                  disabled: busy,
                  size: "sm",
                  onClick: () => doAction(
                    "project.canvas",
                    project.projects ? { projectId: item.id } : { canvasId: item.id }
                  ),
                  children: [
                    project.projects && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Glyph, { name: "folder" }),
                    project.projects ? item.name || "\u9879\u76EE " + (i + 1) : item.title || "\u753B\u5E03 " + (i + 1)
                  ]
                },
                item.id
              )),
              !(project.projects || project.boards).length && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                import_dsh_client_ui_primitives8.Button,
                {
                  size: "sm",
                  variant: "outline",
                  disabled: busy,
                  onClick: () => {
                    try {
                      open(
                        "wtt-creation-workbench",
                        project.projectId ? { projectId: project.projectId } : void 0
                      );
                    } catch (e) {
                      fail(e.message);
                    }
                  },
                  children: "\u6253\u5F00\u5DE5\u4F5C\u53F0"
                }
              ),
              project.canChangeProject && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                import_dsh_client_ui_primitives8.Button,
                {
                  size: "sm",
                  disabled: busy,
                  onClick: () => doAction("project.canvas", { projectId: "" }),
                  children: "\u6362\u9879\u76EE"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", disabled: busy, onClick: () => doAction("project.canvas"), children: project.projects ? "\u5237\u65B0\u9879\u76EE" : "\u5237\u65B0\u753B\u5E03" })
            ]
          }
        ),
        project.choices && !job.blocked && phase === "review" && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "wt-step-actions", role: "group", "aria-label": "\u9009\u62E9\u5267\u672C\u7248\u672C", children: project.choices.map((choice, i) => /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
          import_dsh_client_ui_primitives8.Button,
          {
            disabled: busy,
            size: "sm",
            onClick: () => doAction("project.select", null, choice.jobId),
            children: [
              "\u7B2C ",
              i + 1,
              " \u5957 \xB7 ",
              new Date(choice.updated).toLocaleString(),
              " \xB7 ",
              choice.count,
              " \u6761",
              " \xB7 V" + choice.versions.join("/V"),
              choice.stale ? "\uFF08\u6709\u65B0\u7248\uFF09" : ""
            ]
          },
          choice.jobId
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(TaskProcess, { fold, children: [
          (back || job.groupOwner) && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("p", { children: [
            job.groupOwner || "\u5C0F\u74E6",
            " \xB7 ",
            project.lead,
            " \xB7 \u5C0F\u5C0F\u74E6"
          ] }),
          !!job.usedSkills?.length && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
            "\u89C4\u5212\u5DF2\u52A0\u8F7D \xB7 ",
            job.usedSkills.join("\u3001")
          ] }),
          fold && project.steps.filter(inProcess).map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            Step,
            {
              done: step.state === "done",
              title: step.title,
              detail: [
                step.worker,
                step.state === "working" ? "\u6267\u884C\u4E2D" : step.state === "checking" ? "\u9A8C\u6536\u4E2D" : null
              ].filter(Boolean).join(" \xB7 ")
            },
            step.stepId || index
          )),
          (project.inputs?.length > 0 || project.model) && !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("summary", { children: [
              project.inputs?.length && "\u6CBF\u7528 " + project.inputs.length + " \u5F20\u539F\u7A3F",
              project.model && "\u89C4\u5212\u6A21\u578B " + project.model
            ].filter(Boolean).join(" \xB7 ") }),
            project.inputs?.map((r) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
              Step,
              {
                done: true,
                title: "\u5267\u672C \xB7 \u7B2C " + r.items.join("\u3001") + " \u6761",
                detail: "V" + r.number,
                run: () => doAction("job", r)
              },
              r.versionId
            )),
            project.steps.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_react13.default.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
                "\u7B2C ",
                i + 1,
                " \u6B65 \xB7",
                " ",
                [
                  s.worker,
                  s.items?.length && range(s.items),
                  s.model?.model && "\u6307\u5B9A " + s.model.model,
                  s.skills?.length && "\u6240\u9009\u6280\u80FD " + s.skills.join("\u3001")
                ].filter(Boolean).join(" \xB7 ")
              ] }),
              (numbered || inProcess(s)) && !!s.skipped?.length && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
                "\u672A\u4F7F\u7528\u7684\u6280\u80FD \xB7 ",
                s.skipped.join("\u3001")
              ] }),
              s.executions?.map((e) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { children: [
                e.models?.length && "\u5B9E\u9645\u6A21\u578B " + e.models.map((m) => m.provider + "/" + m.model).join("\u3001"),
                e.loaded?.length && "\u5DF2\u52A0\u8F7D " + e.loaded.join("\u3001"),
                e.returned?.length && "\u5DE5\u5177\u5DF2\u8FD4\u56DE " + e.returned.join("\u3001")
              ].filter(Boolean).join(" \xB7 ") }, e.taskId))
            ] }, i))
          ] }),
          !!job.quotes?.length && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("summary", { children: "\u5DF2\u6838\u5BF9\u7684\u8D44\u6599\u6458\u5F55" }),
            job.quotes.map((quote, i) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: quote }, i))
          ] })
        ] }),
        numbered ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
          NumberedProgress,
          {
            steps: project.steps,
            blocked: job.blocked,
            busy,
            visit: (o) => doAction("job", o)
          }
        ) : project.steps.map(
          (s, i) => !inProcess(s) && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_react13.default.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
              Step,
              {
                done: s.state === "done",
                title: s.title + (s.items?.length ? " \xB7 \u7B2C " + s.items.join("\u3001") + " \u6761" : ""),
                detail: [
                  s.worker,
                  s.verified?.length && "\u5DF2\u6838 " + s.verified.length + "/" + s.items.length,
                  s.outputs[0]?.items?.length > 0 && s.outputs.length > 1 && "\u7B2C " + s.outputs[0].items.join("\u3001") + " \u6761",
                  s.interaction ? "\u5F85\u5904\u7406" : s.state === "working" ? "\u6267\u884C\u4E2D" : s.state === "blocked" ? "\u9700\u5904\u7406" : s.state === "checking" ? "\u9A8C\u6536\u4E2D" : s.outputs.length ? "V" + s.outputs[0].number : "\u5F85\u6267\u884C"
                ].filter(Boolean).join(" \xB7 "),
                run: s.outputs.length ? () => doAction("job", s.outputs[0]) : void 0
              }
            ),
            s.outputs.slice(1).map((o, n) => /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_dsh_client_ui_primitives8.Button, { size: "sm", onClick: () => doAction("job", o), children: [
              o.items?.length ? "\u7B2C " + o.items.join("\u3001") + " \u6761" : "\u6210\u679C " + (n + 2),
              " \xB7 V",
              o.number
            ] }, o.versionId)),
            !!s.skipped?.length && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("small", { children: [
              "\u672A\u4F7F\u7528\u7684\u6280\u80FD \xB7 ",
              s.skipped.join("\u3001")
            ] }),
            job.instructions?.[i] && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("details", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("summary", { children: "\u6B65\u9AA4\u8981\u6C42" }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: job.instructions[i] })
            ] })
          ] }, i)
        ),
        (error || job.blocked || job.error) && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { role: "alert", children: error || job.blocked || job.error }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "wt-step-actions", children: [
          project.canReplan && !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", disabled: busy, onClick: () => doAction("project.replan"), children: "\u91CD\u65B0\u89C4\u5212\u4E00\u6B21" }),
          project.canResubmit && !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", disabled: busy, onClick: () => doAction("project.resubmit"), children: "\u6309\u539F\u8BA1\u5212\u518D\u63D0\u4EA4" }),
          project.sent && phase === "failed" && !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", disabled: busy, onClick: () => doAction("project.check"), children: "\u6838\u5BF9\u539F\u4EFB\u52A1" }),
          phase === "generating" && !job.blocked && project.state === "running" && project.steps.filter((s) => s.canFill).map((s) => /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
            import_dsh_client_ui_primitives8.Button,
            {
              size: "sm",
              disabled: busy,
              onClick: () => doAction("project.fill"),
              children: [
                "\u4EC5\u8865\u7B2C ",
                s.missing.join("\u3001"),
                " \u6761"
              ]
            },
            s.stepId
          )),
          !project.sent && (phase === "review" || phase === "generating") && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", disabled: busy, onClick: () => doAction("cancel"), children: "\u53D6\u6D88\u59D4\u6258" }),
          project.canApprove && !job.blocked && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            import_dsh_client_ui_primitives8.Button,
            {
              size: "sm",
              variant: project.corrected ? "primary" : "outline",
              disabled: busy,
              onClick: () => doAction("approve"),
              children: "\u786E\u8BA4\u6267\u884C\u8BA1\u5212"
            }
          ),
          project.sent && phase === "generating" && project.state && project.state !== "stopping" && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
              import_dsh_client_ui_primitives8.Button,
              {
                size: "sm",
                disabled: busy,
                onClick: () => doAction(paused ? "resume" : "pause"),
                children: paused ? "\u7EE7\u7EED" : "\u6682\u505C\u540E\u7EED\u6B65\u9AA4"
              }
            ),
            stop ? /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", disabled: busy, onClick: () => doAction("cancel"), children: "\u786E\u8BA4\u505C\u6B62" }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", onClick: () => ask2(false), children: "\u8FD4\u56DE" })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", onClick: () => ask2(true), children: "\u505C\u6B62" })
          ] }),
          project.sent && project.state && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", disabled: busy, onClick: () => doAction("job"), children: "\u5728\u753B\u5E03\u4E2D\u67E5\u770B" }),
          back ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(import_dsh_client_ui_primitives8.Button, { size: "sm", onClick: back, children: "\u8FD4\u56DE\u4EFB\u52A1\u8BB0\u5F55" }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            import_dsh_client_ui_primitives8.Button,
            {
              size: "sm",
              variant: "outline",
              onClick: () => open(taskPanel, { view: "history", jobId: id2 }),
              children: phase === "review" && project.corrected ? "\u67E5\u770B\u5B8C\u6574\u8BA1\u5212" : "\u4EFB\u52A1\u8BE6\u60C5"
            }
          )
        ] })
      ]
    }
  );
}

// src/task-detail.jsx
var import_react14 = __toESM(require("react"), 1);
var import_jsx_runtime14 = require("react/jsx-runtime");
var states2 = {
  generating: "\u751F\u6210\u4E2D",
  review: "\u5F85\u786E\u8BA4",
  publishing: "\u5199\u5165\u4E2D",
  completed: "\u5DF2\u4EA4\u4ED8",
  failed: "\u5931\u8D25",
  interrupted: "\u5DF2\u4E2D\u65AD",
  cancelled: "\u5DF2\u53D6\u6D88"
};
function statusLabel(job) {
  if (job.groupOwner && job.clarification) return "\u5F85\u8865\u5145";
  return deliveryStatus(job) || states2[job.phase];
}
var when = new Intl.DateTimeFormat("zh-CN", {
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false
});
function History({ rows, showJob, onNew }) {
  const [query, filter] = (0, import_react14.useState)("");
  const list = rows?.filter(
    (j) => [j.title, j.groupOwner, j.botName, statusLabel(j), j.number && "V" + j.number].filter(Boolean).join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );
  const attention = (j) => ["review", "interrupted", "failed"].includes(j.phase);
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(Block, { title: "\u4F1A\u8BDD\u4EFB\u52A1", action: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { run: () => onNew({}), children: "\u65B0\u4EFB\u52A1" }), children: [
    (rows?.length > 5 || query) && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      import_dsh_client_ui_primitives3.Input,
      {
        type: "search",
        placeholder: "\u641C\u7D22\u4EFB\u52A1\u3001\u673A\u5668\u4EBA\u6216\u7248\u672C",
        "aria-label": "\u641C\u7D22\u4EFB\u52A1",
        value: query,
        onChange: (e) => filter(e.target.value)
      }
    ),
    !rows && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { role: "status", children: "\u8BFB\u53D6\u4E2D\u2026" }),
    rows?.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: "\u672C\u6B21\u5BF9\u8BDD\u8FD8\u6CA1\u6709\u4EFB\u52A1" }) : list?.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: "\u6CA1\u6709\u5339\u914D\u7684\u4EFB\u52A1" }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "wb-records", children: list?.sort((a, b) => Number(attention(b)) - Number(attention(a))).map((j) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("button", { type: "button", className: "wb-history", onClick: () => showJob(j.id), children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "wb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("strong", { children: j.title }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { "data-state": j.phase, children: statusLabel(j) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { children: [
        j.groupOwner && j.groupOwner !== j.botName && j.groupOwner + "\u7EDF\u7B79",
        j.botName,
        j.number && "V" + j.number,
        j.kind === "exam" && j.count && j.count + " \u9898",
        j.kind === "lesson" && j.pageCount && j.pageCount + " \u9875",
        when.format(j.updated)
      ].filter(Boolean).join(" \xB7 ") })
    ] }, j.id)) })
  ] });
}
function CopyText({ text }) {
  const [result, set] = (0, import_react14.useState)("");
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "wb-actions", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      Btn,
      {
        run: async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("\u5DF2\u590D\u5236");
          } catch {
            set("\u590D\u5236\u53D7\u9650\uFF0C\u53EF\u9009\u4E2D\u6B63\u6587\u624B\u52A8\u590D\u5236");
          }
        },
        children: "\u590D\u5236\u6B63\u6587"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { role: "status", children: result })
  ] });
}
function Citations({ refs, job, jump }) {
  return refs.map((r, i) => {
    const row = job.evidence.find((e) => e.id === r.id);
    function open() {
      if (row.lib)
        jump("wtt-knowledge", {
          workspace: job.workspace,
          lib: row.lib,
          path: row.path,
          hash: row.hash
        });
      else if (row.id === "S1") jump("wtt-wanalysis", job.stock);
      else jump("wtt-creation-workbench", job.source);
    }
    return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("blockquote", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { children: [
        "\u300C",
        r.quote,
        "\u300D"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("button", { type: "button", className: "wb-link", onClick: open, children: [
        row?.library && row.library + " / ",
        r.label,
        " \xB7 ",
        r.hash?.slice?.(0, 8)
      ] })
    ] }, i);
  });
}
function Preview({ job, jump, page, showJob }) {
  const { draft } = job;
  if (draft.kind === "writer")
    return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "wb-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "wb-paper", children: draft.markdown }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(DeliveryFiles, { files: draft.files }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(CopyText, { text: draft.markdown }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Citations, { refs: draft.refs, job, jump })
    ] });
  if (draft.kind === "lesson")
    return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
      page && page > draft.pages.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(ErrorText, { children: [
        "\u8BE5\u8BFE\u4EF6\u53EA\u6709 ",
        draft.pages.length,
        " \u9875"
      ] }),
      draft.pages.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(
        "article",
        {
          className: "wb-result",
          "data-page": i + 1,
          hidden: !!page && page !== i + 1,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
              "\u7B2C ",
              i + 1,
              " \u9875 \xB7 ",
              { list: "\u8981\u70B9", compare: "\u5BF9\u7167", steps: "\u6B65\u9AA4" }[p.layout]
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h3", { children: p.title }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: p.lead }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("ul", { children: p.points.map((point, k) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("li", { children: point }, k)) }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Citations, { job, refs: p.refs, jump }),
            page && !p.refs.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { children: "\u8FD9\u9875\u6CA1\u6709\u6807\u6CE8\u51FA\u5904" }),
            p.notes && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("details", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("summary", { children: "\u8BB2\u5E08\u5907\u6CE8" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: p.notes })
            ] })
          ]
        },
        i
      ))
    ] });
  return draft.questions.map((q, i) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("article", { className: "wb-result", "data-question": i + 1, children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("strong", { children: [
      i + 1,
      " \xB7 ",
      q.stem
    ] }),
    q.options.map((s, k) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { children: [
      String.fromCharCode(65 + k),
      ". ",
      s
    ] }, k)),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("b", { children: [
      "\u7B54\u6848\u3000",
      q.answer.map((n) => String.fromCharCode(65 + n)).join("\u3001")
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: q.explanation }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("blockquote", { children: [
      "\u300C",
      q.quote,
      "\u300D",
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { children: job.parentId && job.source.type === "pptx" && /^第 (\d+) 页/.test(q.source.title) ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(Btn, { run: () => showJob(job.parentId, Number(q.source.title.match(/^第 (\d+) 页/)[1])), children: [
        q.source.title,
        " \xB7 V",
        job.source.number
      ] }) : q.source.title + " \xB7 V" + job.source.number })
    ] })
  ] }, i));
}
function Detail({
  job,
  page,
  call,
  showJob,
  update,
  busy,
  perform,
  back,
  onNew,
  jump,
  data
}) {
  const [agreed, set] = (0, import_react14.useState)(null);
  const [stop, confirm] = (0, import_react14.useState)(false);
  if (!job) return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: "\u6B63\u5728\u8BFB\u53D6\u4EFB\u52A1\u2026" });
  if (job.project)
    return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      ProjectCard,
      {
        job,
        open: jump,
        call,
        back,
        reload: () => update(job.id, () => call("job", { id: job.id }))
      }
    );
  const { id: id2, revision: revision2, phase, kind, draft, receipt, headVersionId: head, source, options } = job;
  const exam = kind === "exam", lesson = kind === "lesson", done = phase === "completed";
  const chatOnly = job.chatOnly && !job.groupOwner || !!job.outputs;
  const readOnly = job.readOnly || chatOnly && job.chatReadOnly;
  const fresh = source && head && head !== source.versionId;
  const post = (action2) => perform(async () => {
    await update(
      id2,
      () => call(action2, { id: id2, revision: revision2, confirmed: true, acceptedHead: agreed, returnDetail: true })
    );
  });
  const bot = data.profiles.find((p) => p.id === job.botId);
  const link = receipt?.source;
  const deliver = chatOnly ? "\u786E\u8BA4\u4EA4\u4ED8\u5230\u5BF9\u8BDD" : exam ? "\u786E\u8BA4\u5165\u5E93 " + job.count + " \u9898" : job.revise ? "\u786E\u8BA4\u8FFD\u52A0\u7248\u672C" : "\u786E\u8BA4\u5199\u5165\u753B\u5E03";
  const writing = phase === "publishing";
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "wb-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { quiet: true, run: back, children: "\u2039 \u4EFB\u52A1\u5217\u8868" }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { role: "status", "data-state": phase, children: statusLabel(job) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(Block, { title: draft?.title || job.goal, children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { className: "wb-meta", children: [
        [job.groupOwner, job.delegator?.name, job.botName].filter((n, i, a) => n && a.indexOf(n) === i).join(" \u2192 "),
        lesson ? " \xB7 " + job.pageCount + " \u9875" : exam ? " \xB7 " + job.count + " \u9898" : "",
        job.preview?.editable && !done ? " \xB7 \u5DF2\u6838\u9A8C\u53EF\u7F16\u8F91 PPTX" : ""
      ] }),
      !chatOnly && !job.chatDelivered && !(job.groupOwner && job.clarification) && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { children: [
        job.target ? job.target.projectName + " / " + job.target.title : "\u9884\u89C8 \xB7 \u5C1A\u672A\u6307\u5B9A\u753B\u5E03",
        exam ? " \u2192 " + job.course.name : ""
      ] }),
      source && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Source, { source, jump, examJobId: done && exam ? id2 : null }),
      !!job.skippedSkills?.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { role: "status", children: [
        job.skillIssue || "\u6280\u80FD\u4E0D\u53EF\u7528\u6216\u8D85\u51FA\u9650\u5236",
        " \xB7 \u672A\u52A0\u8F7D ",
        job.skippedSkills.join("\u3001")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("details", { className: "wb-info", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("summary", { children: "\u4EFB\u52A1\u8BE6\u60C5" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "wb-stack", children: [
          draft && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: job.goal }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
            modelLabel(job.route),
            " \xB7 \u7B2C ",
            job.attempt,
            " \u6B21 \xB7 ",
            id2.slice(0, 8)
          ] }),
          job.dispatch?.steps.filter((s) => s.decision).map((s) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
            "\u8D1F\u8D23\u4EBA\u7B54\u590D \xB7 ",
            s.decision
          ] }, s.step)),
          job.outputs?.map((s) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { children: [
            s.done ? "\u2713" : "\xB7",
            " ",
            s.label
          ] }, s.label)),
          !!job.rounds?.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("ol", { children: job.rounds.map((label2, i) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("li", { children: label2 }, i)) }),
          !!job.usedSkills?.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
            "\u5DF2\u52A0\u8F7D\u6280\u80FD \xB7 ",
            job.usedSkills.join("\u3001")
          ] }),
          lesson && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
            labelFor(templates, options.template),
            " \xB7 \u53EF\u7F16\u8F91",
            options.notes ? " \xB7 \u542B\u8BB2\u5E08\u5907\u6CE8" : ""
          ] }),
          exam && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
            options.singleOnly ? "\u5355\u9009" : "\u6309\u6BD4\u4F8B\u6DF7\u5408",
            " \xB7 \u9010\u9898\u5F15\u7528"
          ] }),
          job.parentId && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("button", { type: "button", className: "wb-link", onClick: () => showJob(job.parentId), children: "\u67E5\u770B\u4E0A\u6E38\u4EFB\u52A1" })
        ] })
      ] }),
      job.dispatch?.selection && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
        job.botName,
        " \xB7 ",
        job.dispatch.selection
      ] }),
      job.dispatch?.steps.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "wb-steps", "aria-label": (job.groupOwner || "\u5C0F\u74E6") + "\u5206\u5DE5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("strong", { children: [
          job.groupOwner || "\u5C0F\u74E6",
          "\u5206\u5DE5 \xB7",
          " ",
          chatOnly && done ? "\u4EA4\u4ED8\u5230\u5BF9\u8BDD" : job.chatDelivered || job.dispatch.automatic || !done && phase === "generating" && job.dispatch.auto ? "\u81EA\u52A8\u4EA4\u4ED8" : done ? "\u786E\u8BA4\u4EA4\u4ED8" : "\u751F\u6210\u9884\u89C8"
        ] }),
        job.dispatch.steps.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("details", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("summary", { children: [
            s.output ? "\u2713 " : "",
            i + 1,
            ". ",
            s.step,
            " \xB7 ",
            s.name,
            s.origin === "\u5DE5\u4F5C\u53F0" ? "\uFF08\u5DE5\u4F5C\u53F0\uFF09" : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { children: s.output?.replace(/^# [^\n]+\n\n/, "") || "\u6682\u65E0\u6210\u679C" }),
          s.model && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { children: [
            s.model,
            s.loaded?.length && "\u5DF2\u52A0\u8F7D " + s.loaded.join("\u3001"),
            s.attempt > 1 && "\u7B2C " + s.attempt + " \u6B21",
            s.parentStep && "\u8F6C\u81EA " + s.parentStep
          ].filter(Boolean).join(" \xB7 ") }),
          s.review && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { children: [
            s.review.by,
            " \xB7 ",
            s.review.reason
          ] })
        ] }, i)),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { children: [
          draft ? "\u2713 " : "",
          job.dispatch.steps.length + 1,
          ". ",
          lesson ? "\u5236\u4F5C\u8BFE\u4EF6" : "\u5B8C\u6210\u6587\u7A3F",
          " \xB7 ",
          job.botName
        ] })
      ] }),
      job.stock && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
        job.stock.name,
        " \xB7 ",
        job.stock.symbol,
        " \xB7 ",
        options.period === "daily" ? "\u65E5\u7EBF" : "\u5468\u7EBF"
      ] }),
      (phase === "generating" || writing) && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { role: "status", className: "wb-working", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("progress", { "aria-label": job.step }),
        job.step
      ] }),
      phase === "interrupted" && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { children: job.step }),
      job.market && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
        "\u672C\u673A\u5F52\u6863 \xB7 \u622A\u81F3 ",
        job.market.asOf,
        " \xB7 ",
        job.market.adjust === "qfq" ? "\u524D\u590D\u6743" : "\u4E0D\u590D\u6743",
        job.market.first && " \xB7 " + job.market.market + " " + job.market.first + " \u81F3 " + job.market.last + " \xB7 \u5FEB\u7167 " + String(job.market.snapshotId).slice(0, 10)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(ErrorText, { children: job.blocked || job.error }),
      job.pointers?.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
        "\u539F\u5F15\u7528 #",
        r.lib,
        " \xB7 ",
        r.hash?.slice(0, 12),
        " ",
        r.page ? " \xB7 \u7B2C " + r.page + " \u9875" : r.first ? " \xB7 \u7B2C " + r.first + " \u884C" : ""
      ] }, i))
    ] }),
    done && receipt && !job.chatDelivered && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(Block, { title: job.step, children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: exam ? receipt.title + " \xB7 " + receipt.count + " \u9898" : link.title + " \xB7 V" + link.number }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
        lesson && receipt.validation.editable ? "\u901A\u8FC7\u53EF\u7F16\u8F91\u6027\u6821\u9A8C \xB7 " : "",
        "\u6821\u9A8C\u7801 " + link.hash.slice(0, 10)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "wb-actions", children: exam ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Btn,
        {
          primary: true,
          run: () => jump("wtt-course-exam", {
            courseId: receipt.courseId,
            paperId: receipt.paperId,
            examJobId: id2,
            title: link.title,
            number: link.number
          }),
          children: "\u6253\u5F00\u8BD5\u5377"
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { primary: true, run: () => jump("wtt-creation-workbench", link), children: "\u5728\u753B\u5E03\u4E2D\u67E5\u770B" }),
        job.follow?.id ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { run: () => showJob(job.follow.id), children: "\u67E5\u770B\u5173\u8054\u7EC3\u4E60" }) : lesson && bot?.rights.includes("delegate") && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(
          Btn,
          {
            run: () => onNew({
              parent: job,
              kind: "exam",
              count: job.follow?.count || 10,
              goal: "\u4F9D\u7167\u786E\u8BA4\u7684\u8BFE\u4EF6\u8BBE\u8BA1\u8BFE\u5802\u7EC3\u4E60"
            }),
            children: [
              "\u91C7\u7528 V",
              link.number,
              " \u51FA\u9898"
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          Btn,
          {
            run: () => onNew({
              parent: job,
              kind,
              botId: job.botId,
              revise: true,
              pageCount: job.pageCount
            }),
            children: "\u7EE7\u7EED\u4FEE\u8BA2"
          }
        )
      ] }) })
    ] }),
    draft && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      Block,
      {
        title: page ? "\u7B2C " + page + " \u9875\u51FA\u5904" : done ? "\u4EA4\u4ED8\u5185\u5BB9" : "\u5185\u5BB9\u9884\u89C8",
        action: page && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { quiet: true, run: () => showJob(id2), children: "\u67E5\u770B\u5168\u90E8" }),
        children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          Preview,
          {
            job: { ...job, workspace: data.workspace },
            jump,
            page,
            showJob
          }
        )
      }
    ),
    !done && !writing && phase !== "cancelled" && !(job.groupOwner && job.clarification) && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "wb-foot wb-stack", children: [
      fresh && job.revise ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(ErrorText, { children: "\u5DF2\u6709\u66F4\u65B0\uFF0C\u4E0D\u80FD\u4ECE\u65E7\u7248\u672C\u8FFD\u52A0" }) : fresh ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Toggle,
        {
          label: "\u5DF2\u6709\u65B0\u7248\u672C\uFF0C\u786E\u8BA4\u91C7\u7528 V" + source.number,
          value: agreed === head,
          on: (ok) => set(ok ? head : null)
        }
      ) : null,
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "wb-actions", children: [
        draft && !job.blocked && !stop && !chatOnly && !job.target && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { disabled: busy, run: () => post("locate"), children: "\u6838\u5BF9\u5F53\u524D\u5DE5\u4F5C\u533A\u7684\u753B\u5E03" }),
        draft && !job.blocked && !stop && readOnly && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { children: "\u672C\u6B21\u4EFB\u52A1\u4EC5\u5141\u8BB8\u9884\u89C8" }),
        draft && !job.blocked && !stop && (chatOnly ? phase === "review" : job.target) && !readOnly && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          Btn,
          {
            primary: true,
            disabled: busy || !!fresh && (job.revise || agreed !== head),
            run: () => post("approve"),
            children: deliver
          }
        ),
        !stop && !job.pendingWrite && ["failed", "interrupted"].includes(phase) && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { primary: true, disabled: busy, run: () => post("retry"), children: job.resumeFiles ? "\u7EE7\u7EED\u5236\u4F5C\u9644\u4EF6" : job.remoteRepair ? "\u786E\u8BA4\u7528\u91CF\u5E76\u8FD4\u4FEE\u4E00\u6B21" : "\u91CD\u65B0\u8C03\u7528\u6A21\u578B" }),
        stop ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { children: draft ? "\u53D6\u6D88\u540E\u4E22\u5F03\u9884\u89C8" : "\u505C\u6B62\u672C\u6B21\u4EFB\u52A1" }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { disabled: busy, run: () => post("cancel"), children: "\u786E\u8BA4\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { quiet: true, run: () => confirm(false), children: "\u4FDD\u7559\u4EFB\u52A1" })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { quiet: true, disabled: busy, run: () => confirm(true), children: "\u53D6\u6D88\u4EFB\u52A1" })
      ] })
    ] })
  ] });
}

// src/task-pane.jsx
var import_jsx_runtime15 = require("react/jsx-runtime");
var import_react16 = require("react");
var tabs = [
  { value: "new", label: "\u65B0\u4EFB\u52A1" },
  { value: "history", label: "\u4EFB\u52A1\u8BB0\u5F55" },
  { value: "manage", label: "\u673A\u5668\u4EBA" },
  { value: "learning", label: "\u8BB0\u5FC6" }
];
function TaskPane({
  ctx,
  sessionId,
  api: api2,
  chat,
  request,
  jump,
  local,
  useMobile,
  useDocumentPortal,
  useTabInfo
}) {
  const { tab } = useTabInfo();
  const visible = tab.visible;
  const area = (0, import_react15.useRef)(), ref = (0, import_react15.useRef)(0), loaded = (0, import_react15.useRef)(0), pending = (0, import_react15.useRef)(false);
  const [data, put] = (0, import_react15.useState)(null);
  const [error, alert] = (0, import_react15.useState)("");
  const [busy, wait] = (0, import_react15.useState)(false);
  const [screen, set] = (0, import_react15.useState)({ view: "new" });
  const [rows, list] = (0, import_react15.useState)(null);
  const [refresh, reset] = (0, import_react15.useState)(0);
  const [job, select] = (0, import_react15.useState)(null);
  const received = (0, import_react15.useRef)(null);
  const id2 = (0, import_react15.useId)();
  const watch = (0, import_react15.useCallback)((fn) => ctx.slots.subscribe("main", fn), [ctx]);
  const addons = (0, import_react15.useSyncExternalStore)(
    watch,
    () => ctx.slots.entries("main").map((e) => e.options.key).join(",")
  ).split(",");
  const call = (0, import_react15.useCallback)(
    (action2, p, signal) => api2(action2, { ...p, sessionId }, signal),
    [sessionId, api2]
  );
  const reload = (0, import_react15.useCallback)(async () => {
    const key = ++loaded.current;
    const value = await call("context");
    if (key === loaded.current) put({ ...value, nonce: key });
    return value;
  }, [call]);
  function navigate(next) {
    alert("");
    ref.current++;
    select(null);
    set({ ...next, key: ref.current });
    area.current?.scrollTo(0, 0);
  }
  const showJob = (jobId, page) => navigate({ view: "history", jobId, page });
  const manage = (botId) => navigate({ view: "manage", botId });
  const onNew = (initial) => navigate({ ...initial, view: "new" });
  const perform = async (task) => {
    if (pending.current) return;
    pending.current = true;
    wait(true);
    alert("");
    try {
      await task();
    } catch (e) {
      alert(e.message);
    } finally {
      wait(false);
      pending.current = false;
    }
  };
  const update = (0, import_react15.useCallback)(
    async (jobId, command) => {
      const key = ref.current;
      if (jobId) {
        const reply = await command?.();
        if (key !== ref.current) return;
        const item = reply?.id === jobId && Object.hasOwn(reply, "blocked") ? reply : await call("job", { id: jobId });
        if (key === ref.current) {
          select((old) => old?.id === jobId && old.revision > item.revision ? old : item);
          received.current = { key, item };
          reset((n) => n + 1);
        }
      } else {
        const all = await call("jobs");
        if (key === ref.current) list(all);
      }
    },
    [call]
  );
  (0, import_react15.useEffect)(() => {
    if (!visible) return;
    let live = true;
    reload().catch((e) => {
      if (live) alert(e.message);
    });
    return () => {
      live = false;
    };
  }, [visible, reload, request]);
  (0, import_react15.useEffect)(() => {
    if (!request) return;
    const key = ref.current;
    let live = true;
    if (request.dispatch) {
      navigate({ view: "history", waiting: true });
      const current = ref.current;
      async function follow() {
        for (let i = 0; i < 35 && live && current === ref.current; i++) {
          const result = await call("dispatch.lookup", { rpc: request.dispatch });
          if (!live || current !== ref.current) return;
          if (result.jobId) {
            showJob(result.jobId);
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, Math.min(600, 60 + i * 60)));
        }
        if (live && current === ref.current) throw Error("\u5C1A\u672A\u6536\u5230\u4EFB\u52A1\u56DE\u6267\uFF0C\u8BF7\u5728\u4EFB\u52A1\u8BB0\u5F55\u6838\u5BF9");
      }
      follow().catch((e) => {
        if (live && current === ref.current) {
          navigate({ view: "history" });
          alert(e.message);
        }
      });
    } else if (request.adopt || request.page) {
      call("jobs").then(async (records) => {
        const row = records.find(
          (j) => j.kind === "lesson" && (j.phase === "completed" || request.page && j.phase === "review")
        );
        if (!live || key !== ref.current) return;
        if (!row) {
          navigate({ view: "history" });
          alert("\u8BF7\u5148\u5728\u672C\u4F1A\u8BDD\u4E2D\u9009\u62E9\u5DF2\u4EA4\u4ED8\u7684\u8BFE\u4EF6");
          return;
        }
        if (request.page) {
          showJob(row.id, request.page);
          return;
        }
        const parent = await call("job", { id: row.id });
        if (!live || key !== ref.current) return;
        if (!parent.receipt) {
          showJob(row.id);
          return;
        }
        onNew({ ...request, parent });
      }).catch((e) => {
        if (live) alert(e.message);
      });
    } else navigate(request);
    return () => {
      live = false;
    };
  }, [request, call]);
  (0, import_react15.useEffect)(() => {
    if (!visible || screen.waiting || screen.view !== "history") return;
    const key = ref.current;
    const abort = new AbortController();
    const isActive = (j) => ["generating", "publishing"].includes(j.phase);
    let live = true, timer;
    async function poll(revision2) {
      if (!live || key !== ref.current) return;
      try {
        const fields = screen.jobId ? { id: screen.jobId, ...revision2 != null ? { revision: revision2, wait: true } : {} } : {};
        const item = await call(screen.jobId ? "job" : "jobs", fields, abort.signal);
        if (!live || key !== ref.current) return;
        if (screen.jobId) {
          select(
            (old) => old?.id === item.id && (old.revision > item.revision || old.revision === item.revision && old.blocked === item.blocked && old.headVersionId === item.headVersionId) ? old : item
          );
          if (item.project && isActive(item)) {
            timer = setTimeout(poll, 1e3);
            return;
          } else if (isActive(item)) return void poll(item.revision);
          if (item.draft || item.quotes?.length || item.blocked) timer = setTimeout(poll, 5500);
        } else {
          list(item);
          timer = setTimeout(poll, item.some(isActive) ? 1e3 : 1e4);
        }
      } catch (e) {
        if (live && key === ref.current) alert(e.message);
      }
    }
    const last = received.current;
    received.current = null;
    if (last?.key === key && last.item.id === screen.jobId) {
      if (isActive(last.item)) poll(last.item.revision);
      else if (last.item.draft || last.item.quotes?.length || last.item.blocked)
        timer = setTimeout(poll, 5500);
    } else poll();
    return () => {
      live = false;
      abort.abort();
      clearTimeout(timer);
    };
  }, [visible, screen, call, refresh]);
  (0, import_react15.useEffect)(() => {
    if (!visible || screen.view !== "history") return;
    function refreshTask({ detail }) {
      if (detail?.sessionId !== sessionId || screen.jobId && screen.jobId !== detail.id) return;
      update(screen.jobId).catch((e) => alert(e.message));
    }
    window.addEventListener("wtt-task-updated", refreshTask);
    return () => window.removeEventListener("wtt-task-updated", refreshTask);
  }, [sessionId, screen, update, visible]);
  (0, import_react15.useEffect)(() => {
    function refreshSpace(e) {
      if (e.detail !== sessionId || !visible) return;
      reload().then(() => {
        if (screen.jobId) return update(screen.jobId);
      }).catch((e2) => alert(e2.message));
    }
    window.addEventListener("wtt-space-refresh", refreshSpace);
    return () => window.removeEventListener("wtt-space-refresh", refreshSpace);
  }, [sessionId, screen.jobId, update, reload, visible]);
  const props = { data, busy, call, jump, perform, manage, onNew, showJob, local };
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "wb-tasks", ref: area, children: [
    /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
        import_dsh_client_ui_primitives9.SegmentedControl,
        {
          id: id2,
          label: "\u5C0F\u74E6\u4EFB\u52A1",
          value: screen.view,
          options: tabs,
          disabled: busy,
          onChange: (view) => navigate({ view })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
        Btn,
        {
          quiet: true,
          disabled: busy,
          run: () => perform(async () => {
            await reload();
            if (screen.view === "history") await update(screen.jobId);
          }),
          children: "\u5237\u65B0"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
      "div",
      {
        className: "wb-content",
        role: "tabpanel",
        id: id2 + "-" + screen.view + "-panel",
        "aria-labelledby": id2 + "-" + screen.view,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ErrorText, { children: error }),
          data?.issues?.map((e, i) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ErrorText, { children: e }, i)),
          !data ? !error && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { children: "\u6B63\u5728\u8BFB\u53D6\u9879\u76EE\u2026" }) : screen.waiting ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { role: "status", children: "\u5C0F\u74E6\u6B63\u5728\u63A5\u6536\u4EFB\u52A1\u2026" }) : screen.view === "learning" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            LearningPanel,
            {
              ...{ ctx, useMobile, useDocumentPortal, call, perform, busy, data }
            },
            data.nonce
          ) : screen.view === "manage" ? /* @__PURE__ */ (0, import_react16.createElement)(
            Manage,
            {
              ...props,
              key: screen.key,
              ...{
                ctx,
                useMobile,
                useDocumentPortal,
                addons,
                reload,
                initial: screen.botId,
                create: screen.create,
                chat
              },
              openLearning: () => navigate({ view: "learning" }),
              onMove: () => {
                alert("");
                area.current?.scrollTo(0, 0);
              }
            }
          ) : screen.view === "history" ? screen.jobId ? /* @__PURE__ */ (0, import_react16.createElement)(
            Detail,
            {
              ...props,
              key: screen.key,
              job,
              page: screen.page,
              back: () => navigate({ view: "history" }),
              update
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(History, { ...props, rows }) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            NewTask,
            {
              ...props,
              initial: screen,
              onBinding: (binding) => put((old) => ({ ...old, binding }))
            },
            screen.key
          )
        ]
      }
    )
  ] });
}

// src/panes.jsx
var import_jsx_runtime16 = require("react/jsx-runtime");
var tabId = (key) => "bot-" + key;
var scoped = (name2) => "wtt.bot." + name2;
var scopeTree = (children) => Object.fromEntries(Object.entries(children).map(([key, spec]) => [scoped(key), spec]));
var workbenchSlots = {
  "wtt.course.conversation": { kind: "single", scope: "session" },
  "wtt.course.documentPreview": { kind: "single", scope: "session" }
};
function useScopedProps(props) {
  const wrap = (fn) => fn && ((name2, ...args) => fn(scoped(name2), ...args));
  const renderSlot = (0, import_react17.useMemo)(() => wrap(props.renderSlot), [props.renderSlot]);
  const renderSlotChain = (0, import_react17.useMemo)(() => wrap(props.renderSlotChain), [props.renderSlotChain]);
  return { ...props, renderSlot, renderSlotChain };
}
function mirrorWorkbench(slots) {
  let cleanup = [], busy = false;
  const clear = () => {
    for (const stop of cleanup.splice(0).reverse()) stop();
  };
  function sync() {
    if (busy) return;
    busy = true;
    const seen = /* @__PURE__ */ new Set();
    function copy(key) {
      if (seen.has(key)) return;
      seen.add(key);
      cleanup.push(slots.subscribe(key, sync));
      for (const entry of slots.entriesOfSlot(key)) {
        const { inject: inject2, store, locale, select, children, component: Component } = entry;
        cleanup.push(
          slots.register(
            {
              ...entry.options,
              inject: inject2,
              store,
              locale,
              select,
              name: scoped(key),
              ...children ? { children: scopeTree(children) } : {}
            },
            function Child(props) {
              const mapped = useScopedProps(props);
              return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Component, { ...mapped });
            }
          )
        );
        for (const child of Object.keys(children || {})) copy(child);
      }
    }
    try {
      clear();
      for (const key of Object.keys(workbenchSlots)) copy(key);
    } catch (error) {
      clear();
      throw error;
    } finally {
      busy = false;
    }
  }
  sync();
  return clear;
}
function usePanels(ctx) {
  const listen = (0, import_react17.useCallback)((fn) => ctx.slots.subscribe("main", fn), [ctx]);
  const read = () => ctx.slots.entries("main").map((e) => e.options.key).join(",");
  return (0, import_react17.useSyncExternalStore)(listen, read).split(",");
}
function Related({ request, panel, api: api2, sessionId, jump }) {
  const [error, fail] = import_react17.default.useState("");
  const fromExam = panel === "wtt-course-exam";
  async function follow() {
    try {
      const { receipt, source, blocked } = await api2("job", { sessionId, id: request.examJobId });
      if (blocked || !receipt) throw Error(blocked || "\u539F\u56DE\u6267\u5DF2\u4E0D\u53EF\u7528");
      const target = fromExam ? source : {
        courseId: receipt.courseId,
        paperId: receipt.paperId,
        title: source.title,
        number: source.number
      };
      jump(fromExam ? "wtt-creation-workbench" : "wtt-course-exam", {
        ...target,
        examJobId: request.examJobId
      });
    } catch (e) {
      fail(e.message);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "wb-related", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("span", { children: [
      request.title,
      " \xB7 V",
      request.number
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives10.Button, { type: "button", size: "sm", variant: "ghost", onClick: follow, children: fromExam ? "\u56DE\u5230\u91C7\u7528\u7A3F" : "\u6253\u5F00\u5BF9\u5E94\u8BD5\u5377" }),
    error && /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { role: "alert", children: error })
  ] });
}
function registerPanes(ctx, api2, chat) {
  const { slots } = ctx;
  let ticket = 0;
  const requests = /* @__PURE__ */ new Map(), listeners = /* @__PURE__ */ new Set(), drafts = /* @__PURE__ */ new Map();
  function open(sessionId, key, target) {
    if (ctx.uiSession.adapter.current.getSnapshot().key !== sessionId || ctx.layout.panelInfo.getSnapshot().activePanelId !== null)
      return;
    if (key !== taskPanel && !slots.entries("main").some((e) => e.options.key === key))
      throw Error(panels.find((p) => p[0] === key)[2] + "\u672A\u542F\u7528");
    if (target) {
      requests.set(sessionId + "|" + key, { ...target, ticket: ++ticket });
      for (const notify of listeners) notify();
    }
    ctx.sidebarRight.openTab(tabId(key));
  }
  const subscribe = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };
  for (const [key, label2] of [...panels, [taskPanel, "\u4EFB\u52A1"]]) {
    const id2 = tabId(key);
    const workbench = key === panels[0][0];
    ctx.effect(
      () => ctx.sidebarRightTabs.register({ id: id2, kind: id2, title: () => label2, keepMounted: true })
    );
    ctx.effect(
      () => slots.inject(
        "sidebar.right.pane.tab",
        () => slots.register(
          {
            name: "sidebar.right.pane.tab",
            key: id2,
            ...workbench ? { children: scopeTree(workbenchSlots) } : {}
          },
          function Pane(props) {
            const watch = (0, import_react17.useCallback)((fn) => slots.subscribe("main", fn), []);
            const entry = (0, import_react17.useSyncExternalStore)(
              watch,
              () => slots.entries("main").find((e) => e.options.key === key)
            );
            const injected = (0, import_react17.useMemo)(() => entry?.inject?.() || {}, [entry]);
            const mapped = useScopedProps(props);
            const session = props.sessionId;
            const local = (0, import_react17.useMemo)(() => {
              if (!drafts.has(session)) drafts.set(session, { forms: /* @__PURE__ */ new Map(), profiles: /* @__PURE__ */ new Map() });
              return drafts.get(session);
            }, [session]);
            const handle = session + "|" + key;
            const request = (0, import_react17.useSyncExternalStore)(subscribe, () => requests.get(handle));
            import_react17.default.useEffect(
              () => () => {
                if (request && requests.get(handle) === request) requests.delete(handle);
              },
              [request, handle]
            );
            const jump = (0, import_react17.useCallback)((name2, target) => open(session, name2, target), [session]);
            return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "wtt-bot-pane", "data-panel": key, children: key === taskPanel ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              TaskPane,
              {
                ...props,
                ctx,
                api: api2,
                chat: (botId) => chat(session, botId),
                jump,
                request,
                local
              },
              session
            ) : entry ? /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "wb-surface", children: [
              request?.examJobId && /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                Related,
                {
                  sessionId: session,
                  request,
                  panel: key,
                  api: api2,
                  jump
                },
                request.ticket
              ),
              /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "wb-original", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(entry.component, { ...mapped, ...injected, botTarget: request }) })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("p", { children: [
              "\u8BF7\u542F\u7528 WTT ",
              label2,
              "\u63D2\u4EF6"
            ] }) });
          }
        )
      )
    );
  }
  ctx.effect(() => slots.inject(scoped("wtt.course.conversation"), () => mirrorWorkbench(slots)));
  return open;
}

// src/im-platforms.mjs
var platforms = {
  feishu: {
    name: "\u98DE\u4E66",
    fields: { appId: "App ID", appSecret: "App Secret" },
    help: "\u5F00\u542F\u673A\u5668\u4EBA\u5E76\u7533\u8BF7\u79C1\u804A\u3001\u7FA4\u5185 @ \u548C\u53D1\u9001\u6743\u9650\u3002\u8FDE\u63A5\u540E\u5728\u98DE\u4E66\u9009\u62E9\u957F\u8FDE\u63A5\uFF0C\u8BA2\u9605 im.message.receive_v1 \u5E76\u53D1\u5E03\u5E94\u7528\u3002",
    url: "https://open.feishu.cn/app"
  },
  dingtalk: {
    name: "\u9489\u9489",
    fields: { clientId: "Client ID / AppKey", clientSecret: "Client Secret / AppSecret" },
    help: "\u521B\u5EFA\u4F01\u4E1A\u5185\u90E8\u5E94\u7528\uFF0C\u6DFB\u52A0\u673A\u5668\u4EBA\uFF0C\u6D88\u606F\u63A5\u6536\u9009\u62E9 Stream \u6A21\u5F0F\uFF0C\u53D1\u5E03\u5E76\u8BBE\u7F6E\u53EF\u7528\u8303\u56F4\u3002",
    url: "https://open-dev.dingtalk.com/"
  },
  wecom: {
    name: "\u4F01\u4E1A\u5FAE\u4FE1",
    fields: { botId: "Bot ID", secret: "Secret" },
    help: "\u9009\u62E9\u667A\u80FD\u673A\u5668\u4EBA API \u6A21\u5F0F\uFF0C\u542F\u7528\u957F\u8FDE\u63A5\u3002\u7FA4\u673A\u5668\u4EBA Webhook \u4E0D\u9002\u7528\u3002",
    url: "https://work.weixin.qq.com/"
  },
  qq: {
    name: "QQ",
    fields: { appId: "App ID", appSecret: "App Secret" },
    help: "\u4F7F\u7528 QQ \u5B98\u65B9\u673A\u5668\u4EBA\uFF0C\u914D\u7F6E IP \u767D\u540D\u5355\u3001\u5355\u804A\u4E0E\u7FA4 @ \u4E8B\u4EF6\u3002\u9700\u8D26\u53F7\u652F\u6301 WebSocket \u7F51\u5173\u548C\u88AB\u52A8\u56DE\u590D\u7A97\u53E3\u3002",
    url: "https://q.qq.com/"
  },
  telegram: {
    name: "Telegram",
    fields: { token: "Bot Token" },
    help: "\u5728 BotFather \u521B\u5EFA\u673A\u5668\u4EBA\uFF0C\u79C1\u804A\u70B9 Start\u3002\u9700\u505C\u7528\u8BE5\u673A\u5668\u4EBA\u7684 Webhook \u548C\u5176\u4ED6\u8F6E\u8BE2\u5BA2\u6237\u7AEF\u3002",
    url: "https://t.me/BotFather"
  },
  discord: {
    name: "Discord",
    fields: { token: "Bot Token" },
    help: "\u5728\u5E94\u7528\u7684 Bot \u9875\u9762\u83B7\u53D6\u4EE4\u724C\uFF0C\u9080\u8BF7\u673A\u5668\u4EBA\u5230\u670D\u52A1\u5668\uFF0C\u5141\u8BB8\u67E5\u770B\u9891\u9053\u548C\u53D1\u9001\u6D88\u606F\u3002",
    url: "https://discord.com/developers/applications"
  },
  slack: {
    name: "Slack",
    fields: { botToken: "Bot Token \xB7 xoxb", appToken: "App Token \xB7 xapp" },
    help: "\u542F\u7528 Socket Mode\uFF0C\u5E94\u7528\u4EE4\u724C\u6388\u6743 connections:write\u3002\u8BA2\u9605 message.im \u548C app_mention\uFF0C\u6388\u6743 chat:write\u3001im:history\u3001app_mentions:read \u540E\u5B89\u88C5\u3002",
    url: "https://api.slack.com/apps"
  }
};
var publicField = (key) => ["appId", "clientId", "botId"].includes(key);

// src/channels-view.jsx
var import_react19 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives12 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/receiver-settings.jsx
var import_react18 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives11 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime17 = require("react/jsx-runtime");
var keyOf = (item) => item ? item.kind + "/" + item.id : "";
var nameOf = (item) => item.kind === "group" ? "\u7FA4\u804A \xB7 " + item.name : item.kind === "dm" ? "\u673A\u5668\u4EBA \xB7 " + item.name : item.name;
function ReceiverSettings({
  api: api2,
  sessionId,
  routeVersion,
  visit,
  updated,
  refresh,
  locked: locked2,
  saved,
  onSaved
}) {
  const [state, set] = (0, import_react18.useState)(null);
  const [error, fail] = (0, import_react18.useState)("");
  const [saving, lock] = (0, import_react18.useState)(false);
  const [pick, choose2] = (0, import_react18.useState)("");
  const done = onSaved;
  const [version, retry] = (0, import_react18.useState)(0);
  const active = (0, import_react18.useRef)(null);
  function fill(result) {
    set(result);
    choose2(keyOf(result.selected));
  }
  (0, import_react18.useEffect)(() => {
    const abort = active.current = new AbortController();
    fail("");
    api2("channel.info", { sessionId }, abort.signal).then((result) => {
      if (!abort.signal.aborted) fill(result);
    }).catch((e) => {
      if (!abort.signal.aborted) fail(e.message);
    });
    return () => abort.abort();
  }, [api2, sessionId, version]);
  const item = state?.options.find((o) => keyOf(o) === pick);
  const position = state?.position;
  const changed = !!item && keyOf(state.selected) !== pick;
  const busy = locked2 || saving;
  async function save() {
    if (busy || !item || !changed) return;
    lock(true);
    fail("");
    done(false);
    const signal = active.current.signal;
    try {
      if (state.version !== routeVersion) throw Error("\u8FDE\u63A5\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0");
      const result = await api2(
        "channel.save",
        {
          sessionId,
          confirmed: true,
          version: state.version,
          kind: item.kind,
          id: item.id,
          revision: item.revision
        },
        signal
      );
      if (!signal.aborted) {
        fill(result);
        done(result.version);
        updated();
        refresh();
      }
    } catch (e) {
      if (!signal.aborted) fail(e.message);
    } finally {
      if (!signal.aborted) lock(false);
    }
  }
  if (!state)
    return error ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { role: "alert", children: [
      error,
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.Button, { size: "sm", onClick: () => retry((v) => v + 1), children: "\u91CD\u8BD5" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("small", { role: "status", children: "\u6B63\u5728\u8BFB\u53D6\u63A5\u5F85\u8BBE\u7F6E\u2026" });
  const choice = (o) => /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("option", { value: keyOf(o), children: nameOf(o) }, keyOf(o));
  const bots = state.options.filter((o) => o.kind === "dm");
  const groups = state.options.filter((o) => o.kind === "group");
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wt-receiver", children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("label", { children: [
      "\u63A5\u5F85\u5BF9\u8C61",
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
        "select",
        {
          "aria-label": "\u63A5\u5F85\u5BF9\u8C61",
          disabled: busy,
          value: pick,
          onChange: (e) => {
            choose2(e.target.value);
            done(false);
            fail("");
          },
          children: [
            !state.selected && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("option", { value: "", disabled: true, children: state.elsewhere ? "\u5DF2\u5728\u5176\u4ED6\u5DE5\u4F5C\u533A\u8BBE\u7F6E" : "\u539F\u63A5\u5F85\u5BF9\u8C61\u4E0D\u53EF\u7528" }),
            state.options.filter((o) => o.kind === "workbench" || o.kind === "chief").map(choice),
            !!bots.length && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("optgroup", { label: "\u673A\u5668\u4EBA", children: bots.map(choice) }),
            !!groups.length && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("optgroup", { label: "\u7FA4\u804A", children: groups.map(choice) })
          ]
        }
      )
    ] }),
    item?.kind === "chief" && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("small", { children: "\u5728\u300C\u5C0F\u74E6 \xB7 \u5FAE\u4FE1\u300D\u5BF9\u8BDD\u4E0B\u65B9\u9009\u62E9\u5DE5\u4F5C\u533A\uFF0C\u6216\u5728\u5FAE\u4FE1\u53D1\u9001\u300C\u5DE5\u4F5C\u533A\u300D\u3002" }),
    item?.kind === "workbench" && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("small", { children: "\u5728\u5FAE\u4FE1\u53D1\u9001\u300C\u83DC\u5355\u300D\u5207\u6362\u9879\u76EE\u6216\u753B\u5E03\u3002" }),
      position && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wt-channel-location", children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("small", { children: "\u5FAE\u4FE1\u5DE5\u4F5C\u4F4D\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { children: [
          position.projectName,
          " / ",
          position.canvasTitle || "\u6682\u65E0\u753B\u5E03"
        ] })
      ] }),
      saved === state.version && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("small", { role: "status", children: "\u5DF2\u6062\u590D\u5DE5\u4F5C\u53F0\u63A5\u5F85" })
    ] }),
    (item?.kind === "dm" || item?.kind === "group") && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("small", { children: [
      item.kind === "group" ? "\u7FA4\u4E3B\u5148\u63A5\u8BDD\uFF0C\u53EF @ \u6210\u5458\u6216\u8981\u6C42\u56E2\u961F\u7814\u8BA8\u3002" : "\u8FD9\u4F4D\u673A\u5668\u4EBA\u5C06\u5904\u7406\u540E\u7EED\u5FAE\u4FE1\u79C1\u804A\u3002",
      "\u4E13\u5C5E\u8D44\u6599\u548C\u8BB0\u5FC6\u4EC5\u5728\u684C\u9762\u67E5\u770B\u3002"
    ] }),
    state.elsewhere && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { role: "alert", children: "\u4FDD\u5B58\u540E\u5C06\u66FF\u6362\u5176\u4ED6\u5DE5\u4F5C\u533A\u7684\u63A5\u5F85\u8BBE\u7F6E\u3002" }),
    error && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { role: "alert", children: error }),
    changed ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wt-channel-commit", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("small", { children: [
        "\u540E\u7EED\u6D88\u606F\u8FDB\u5165\u300C",
        item?.kind === "chief" ? "\u5C0F\u74E6 \xB7 \u5FAE\u4FE1" : item?.name,
        "\u300D\uFF0C\u666E\u901A\u56DE\u590D\u53D1\u56DE\u672C\u4EBA\u5FAE\u4FE1\u3002"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.Button, { variant: "primary", disabled: busy || !item, onClick: save, children: saving ? "\u6B63\u5728\u4FDD\u5B58\u2026" : "\u4FDD\u5B58\u63A5\u5F85" })
    ] }) : state.sessionId && /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wt-channel-visit", children: [
      saved === state.version && /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("small", { role: "status", children: "\u5DF2\u4FDD\u5B58" }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
        import_dsh_client_ui_primitives11.Button,
        {
          size: "sm",
          variant: "outline",
          disabled: busy,
          onClick: () => visit(state.sessionId).catch((e) => fail(e.message)),
          children: "\u6253\u5F00\u63A5\u5F85\u4F1A\u8BDD"
        }
      )
    ] })
  ] });
}

// src/channels-view.jsx
var import_jsx_runtime18 = require("react/jsx-runtime");
function ProjectOptions({ projects }) {
  return projects.map((p) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("option", { value: p.id, children: projectLabel(projects, p) }, p.id));
}
function Start({ state, busy, change }) {
  const expired = state.phase === "expired";
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    import_dsh_client_ui_primitives12.Button,
    {
      variant: "primary",
      disabled: busy,
      onClick: () => change(expired ? "pair" : "connect", {}),
      children: busy ? "\u6B63\u5728\u83B7\u53D6\u4E8C\u7EF4\u7801\u2026" : expired ? "\u91CD\u65B0\u626B\u7801" : "\u8FDE\u63A5\u5FAE\u4FE1"
    }
  );
}
function Pair({ state, busy, change }) {
  const [pin, input] = (0, import_react19.useState)("");
  const qr = (0, import_react19.useMemo)(() => {
    if (state.phase !== "scan" || !state.qr) return null;
    try {
      const code = require_qrcode()(0, "M");
      code.addData(state.qr);
      code.make();
      return code.createDataURL(5, 20);
    } catch {
      return null;
    }
  }, [state.phase, state.qr]);
  const focus = (0, import_react19.useRef)(null);
  (0, import_react19.useEffect)(() => {
    if (state.phase === "pin") focus.current?.focus();
  }, [state.phase]);
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
    state.phase === "scan" && (qr ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-qr", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("img", { src: qr, alt: "\u5FAE\u4FE1\u626B\u7801\u7ED1\u5B9A\u4E8C\u7EF4\u7801" }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { children: "\u7528\u672C\u4EBA\u5FAE\u4FE1\u626B\u4E00\u626B" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { role: "alert", children: "\u4E8C\u7EF4\u7801\u65E0\u6CD5\u663E\u793A\uFF0C\u8BF7\u53D6\u6D88\u672C\u6B21\u626B\u7801\u540E\u91CD\u8BD5\u3002" })),
    state.phase === "scanned" && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u8BF7\u5728\u5FAE\u4FE1\u4E2D\u786E\u8BA4\u8FDE\u63A5\uFF0C\u5B8C\u6210\u540E\u4F1A\u81EA\u52A8\u66F4\u65B0\u3002" }),
    state.phase === "pin" && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
      "form",
      {
        className: "wt-pin",
        onSubmit: (e) => {
          e.preventDefault();
          if (!pin || busy) return;
          change("pin", { pin, pairingId: state.pairingId });
          input("");
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
            "\u624B\u673A\u5FAE\u4FE1\u6821\u9A8C\u7801",
            /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
              import_dsh_client_ui_primitives12.Input,
              {
                ref: focus,
                type: "password",
                inputMode: "numeric",
                autoComplete: "one-time-code",
                maxLength: 10,
                value: pin,
                disabled: busy,
                onChange: (e) => input(e.target.value.replace(/\D/g, ""))
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { type: "submit", variant: "primary", disabled: busy || !pin, children: "\u63D0\u4EA4\u6821\u9A8C\u7801" })
        ]
      }
    ),
    state.pairingId && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      import_dsh_client_ui_primitives12.Button,
      {
        disabled: busy,
        variant: "outline",
        onClick: () => change("cancel", { pairingId: state.pairingId }),
        children: "\u53D6\u6D88\u626B\u7801"
      }
    )
  ] });
}
function Settings2({ state, busy, change, confirm }) {
  const [folder, choose2] = (0, import_react19.useState)("");
  (0, import_react19.useEffect)(() => choose2(""), [state.parentProjectId]);
  const id2 = folder || state.parentProjectId;
  const project = state.projects.find((p) => p.id === id2);
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("details", { className: "wt-channel-settings", children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("summary", { children: "\u8FDE\u63A5\u8BBE\u7F6E" }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-receiver", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
        "\u5DE5\u4F5C\u53F0\u65B0\u5EFA\u5FAE\u4FE1\u9879\u76EE\u7684\u5B58\u653E\u76EE\u5F55",
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "select",
          {
            "aria-label": "\u5FAE\u4FE1\u65B0\u5EFA\u9879\u76EE\u7684\u5B58\u653E\u76EE\u5F55",
            value: id2,
            disabled: busy,
            onChange: (e) => choose2(e.target.value),
            children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(ProjectOptions, { projects: state.projects })
          }
        )
      ] }),
      project && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { className: "wt-channel-path", children: project.path }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { size: "sm", className: "wt-channel-danger", disabled: busy, onClick: confirm, children: "\u65AD\u5F00\u5FAE\u4FE1" }),
        project && id2 !== state.parentProjectId && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          import_dsh_client_ui_primitives12.Button,
          {
            size: "sm",
            variant: "outline",
            disabled: busy,
            onClick: () => change("parent", { parentProjectId: id2 }),
            children: "\u4FDD\u5B58\u76EE\u5F55"
          }
        )
      ] })
    ] })
  ] });
}
function WechatDialog({ tabs: tabs2, api: api2, sessionId, enabled, close, updated, visit }) {
  const [state, set] = (0, import_react19.useState)(null);
  const [error, fail] = (0, import_react19.useState)("");
  const [busy, lock] = (0, import_react19.useState)(false);
  const [saved, onSaved] = (0, import_react19.useState)(false);
  const [revision2, bump] = (0, import_react19.useState)(0);
  const [confirm, ask2] = (0, import_react19.useState)(null);
  const op = (0, import_react19.useRef)(null);
  const request = (0, import_react19.useCallback)(
    async (action2 = "status", input = {}) => {
      if (!enabled || op.current?.writing) return;
      const writing = action2 !== "status";
      op.current?.ctl.abort();
      const ctl = new AbortController();
      op.current = { writing, ctl };
      if (writing) lock(true);
      try {
        const next = await wechat(
          action2,
          input,
          AbortSignal.any([ctl.signal, AbortSignal.timeout(18e3)])
        );
        if (ctl.signal.aborted) return;
        set(next);
        fail("");
        if (writing) updated();
      } catch (e) {
        if (!ctl.signal.aborted)
          fail(
            e.name === "TimeoutError" ? "\u8FDE\u63A5\u8D85\u65F6\uFF0C\u8BF7\u5237\u65B0\u72B6\u6001\u540E\u518D\u8BD5\u3002" : e.message === "Failed to fetch" ? "\u65E0\u6CD5\u8FDE\u63A5\u5DE5\u4F5C\u53F0\uFF0C\u8BF7\u5237\u65B0\u91CD\u8BD5\u3002" : e.message
          );
      } finally {
        if (!ctl.signal.aborted) {
          op.current = null;
          lock(false);
        }
      }
    },
    [enabled, updated]
  );
  const latest = (0, import_react19.useRef)(request);
  latest.current = request;
  (0, import_react19.useEffect)(() => {
    if (enabled) latest.current();
    else {
      set(null);
      fail("");
      lock(false);
    }
    return () => {
      op.current?.ctl.abort();
      op.current = null;
    };
  }, [enabled]);
  const phase = state?.phase;
  const pairing = isPairing(phase);
  (0, import_react19.useEffect)(() => {
    if (!enabled || !state || busy || error) return;
    const check = () => {
      if (!document.hidden && !op.current) latest.current();
    };
    const timer = setInterval(check, pairing || phase === "connecting" ? 1250 : 4e3);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [enabled, pairing, phase, busy, error, !!state]);
  const change = (key, input) => request(key, { ...input, routeVersion: state?.routeVersion });
  const [label2, dot] = !enabled ? ["\u9700\u542F\u7528\u5DE5\u4F5C\u53F0", "idle"] : error ? ["\u72B6\u6001\u5F85\u6838\u5BF9", "error"] : states[phase] || ["\u6B63\u5728\u8BFB\u53D6", "ongoing"];
  const isBound = state?.bound && !pairing;
  const usable = isBound && phase !== "expired";
  const position = state?.target;
  const refresh = () => request();
  const message = error || state?.error || !state?.routed && state?.targetError;
  if (isBound && confirm && confirm === (state.routeVersion || "legacy") && !error)
    return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      import_dsh_client_ui_primitives12.Modal,
      {
        open: true,
        title: "\u65AD\u5F00\u5FAE\u4FE1\uFF1F",
        tone: "warning",
        className: "wt-modal",
        closeLabel: "\u53D6\u6D88\u65AD\u5F00",
        onClose: () => ask2(null),
        description: "WTT Bot \u548C\u521B\u4F5C\u5DE5\u4F5C\u53F0\u5C06\u540C\u65F6\u505C\u6B62\u6536\u53D1\u5FAE\u4FE1\u6D88\u606F\u3002\u91CD\u65B0\u8FDE\u63A5\u9700\u8981\u626B\u7801\u3002",
        footer: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { variant: "outline", "data-modal-autofocus": "", onClick: () => ask2(null), children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
            import_dsh_client_ui_primitives12.Button,
            {
              variant: "primary",
              disabled: busy,
              onClick: () => {
                ask2(null);
                change("disconnect");
              },
              children: "\u786E\u8BA4\u65AD\u5F00"
            }
          )
        ] })
      }
    );
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    import_dsh_client_ui_primitives12.Modal,
    {
      open: true,
      title: "\u7B2C\u4E09\u65B9\u8FDE\u63A5",
      closeLabel: "\u5173\u95ED",
      className: "wt-modal wt-channels",
      onClose: close,
      children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-form", children: [
        tabs2,
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-channel-title", children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "wt-channel-icon", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.IconLinkOutlineRegular, { size: 21 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u5FAE\u4FE1" }),
            /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u672C\u4EBA\u6587\u5B57\u79C1\u804A \xB7 \u9700\u4FDD\u6301 DSH \u8FD0\u884C" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "wt-channel-phase", role: "status", children: [
            /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.StateDot, { state: dot }),
            label2
          ] }),
          enabled && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
            import_dsh_client_ui_primitives12.Button,
            {
              "aria-label": "\u5237\u65B0\u5FAE\u4FE1\u72B6\u6001",
              title: "\u5237\u65B0\u5FAE\u4FE1\u72B6\u6001",
              size: "sm",
              disabled: busy,
              onClick: () => {
                bump((n) => n + 1);
                refresh();
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.IconRefreshOutlineRegular, { size: 16 })
            }
          )
        ] }),
        !enabled ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { children: unavailable }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
          message && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { role: "alert", children: [
            message,
            error && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { size: "sm", onClick: refresh, children: "\u91CD\u8BD5" })
          ] }),
          state && !error && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
            (phase === "unbound" || phase === "expired") && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Start, { ...{ state, busy, change } }),
            pairing && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Pair, { ...{ state, busy, change } }, state.pairingId),
            usable && (state.routeVersion ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
              ReceiverSettings,
              {
                ...{
                  saved,
                  onSaved,
                  api: api2,
                  sessionId,
                  visit,
                  updated,
                  refresh,
                  routeVersion: state.routeVersion,
                  locked: busy
                }
              },
              JSON.stringify([
                state.routeVersion,
                position?.projectId,
                position?.canvasId,
                revision2
              ])
            ) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u5F53\u524D\u7531\u5DE5\u4F5C\u53F0\u7684\u300C\u5C0F\u5C0F\u74E6\u300D\u63A5\u5F85\u3002\u66F4\u65B0 WTT \u521B\u4F5C\u5DE5\u4F5C\u53F0\u81F3 0.69.0 \u540E\u53EF\u9009\u62E9\u673A\u5668\u4EBA\u6216\u7FA4\u804A\u3002" })),
            position && usable && !state.routeVersion && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-channel-location", children: [
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u5FAE\u4FE1\u5DE5\u4F5C\u4F4D\u7F6E" }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { children: [
                position.projectName,
                " / ",
                position.canvasTitle || "\u6682\u65E0\u753B\u5E03"
              ] })
            ] }),
            isBound && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
              Settings2,
              {
                ...{ state, busy, change },
                confirm: () => ask2(state.routeVersion || "legacy")
              },
              "settings-" + state.routeVersion
            )
          ] })
        ] })
      ] })
    }
  );
}
function ChannelDialog(props) {
  const [platform, choose2] = (0, import_react19.useState)("wechat");
  const [data, set] = (0, import_react19.useState)(null);
  const [error, fail] = (0, import_react19.useState)("");
  const [busy, lock] = (0, import_react19.useState)(false);
  const request = (0, import_react19.useRef)(null);
  const { api: api2, sessionId, updated } = props;
  const perform = (0, import_react19.useCallback)(
    async (action2 = "list", fields = {}) => {
      if (request.current?.writing) return;
      request.current?.controller.abort();
      const controller = new AbortController();
      const writing = action2 !== "list";
      request.current = { controller, writing };
      if (writing) lock(true);
      try {
        const next = await api2("im." + action2, { sessionId, ...fields }, controller.signal);
        if (controller.signal.aborted) return;
        set(next);
        fail("");
        if (writing) updated();
        return next;
      } catch (e) {
        if (!controller.signal.aborted) fail(e.message || "\u65E0\u6CD5\u8BFB\u53D6\u8FDE\u63A5\u72B6\u6001");
      } finally {
        if (!controller.signal.aborted) {
          request.current = null;
          lock(false);
        }
      }
    },
    [sessionId, api2, updated]
  );
  const latest = (0, import_react19.useRef)(perform);
  latest.current = perform;
  (0, import_react19.useEffect)(() => {
    latest.current();
    return () => {
      request.current?.controller.abort();
      request.current = null;
    };
  }, [sessionId]);
  const connected = data?.connections[platform];
  (0, import_react19.useEffect)(() => {
    if (!connected || connected.elsewhere || busy) return;
    const timer = setInterval(() => {
      if (!document.hidden && !request.current) latest.current();
    }, 2500);
    return () => clearInterval(timer);
  }, [connected, busy]);
  const tabs2 = /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "wt-platforms", role: "group", "aria-label": "\u6D88\u606F\u5E73\u53F0", children: Object.entries({ wechat: { name: "\u5FAE\u4FE1" }, ...platforms }).map(([id2, info]) => {
    const row = data?.connections[id2];
    return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
      import_dsh_client_ui_primitives12.Button,
      {
        size: "sm",
        variant: "ghost",
        disabled: busy,
        "aria-pressed": id2 === platform,
        onClick: () => {
          choose2(id2);
          fail("");
        },
        children: [
          row?.phase === "ready" && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.StateDot, { state: row.paired ? "success" : "ongoing" }),
          info.name
        ]
      },
      id2
    );
  }) });
  if (platform === "wechat") return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(WechatDialog, { ...props, tabs: tabs2 });
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    import_dsh_client_ui_primitives12.Modal,
    {
      open: true,
      title: "\u7B2C\u4E09\u65B9\u8FDE\u63A5",
      closeLabel: "\u5173\u95ED",
      className: "wt-modal wt-channels",
      onClose: props.close,
      children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-form", children: [
        tabs2,
        error && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { role: "alert", children: [
          error,
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { size: "sm", onClick: () => perform(), children: "\u5237\u65B0" })
        ] }),
        !data ? !error && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { role: "status", children: "\u6B63\u5728\u8BFB\u53D6\u2026" }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          External,
          {
            ...{ platform, connected, data, busy, perform },
            visit: props.visit
          },
          platform
        )
      ] })
    }
  );
}
function External({ platform, connected: row, data, busy, perform, visit }) {
  const info = platforms[platform];
  const [values, fill] = (0, import_react19.useState)({});
  const [confirm, ask2] = (0, import_react19.useState)(null);
  const [pick, choose2] = (0, import_react19.useState)("");
  const selected = pick || (row ? row.bot : "xiaowa");
  const option = data.options.find((o) => o.id === selected);
  const phase = row?.phase;
  const status = row?.elsewhere ? "\u5176\u4ED6\u5DE5\u4F5C\u533A" : !row ? "\u672A\u8FDE\u63A5" : phase === "ready" ? row.paired ? "\u5DF2\u8FDE\u63A5" : "\u5F85\u672C\u4EBA\u914D\u5BF9" : phase === "retrying" ? "\u6B63\u5728\u91CD\u8FDE" : phase === "connecting" ? "\u6B63\u5728\u8FDE\u63A5" : "\u8FDE\u63A5\u5F02\u5E38";
  const submit = async (action2, extra = {}) => {
    const next = await perform(action2, {
      platform,
      version: row?.version,
      confirmed: true,
      ...extra
    });
    if (next) {
      choose2("");
      ask2(null);
      fill({});
    }
  };
  const receiver = /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
    "\u63A5\u5F85\u5BF9\u8C61",
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("select", { value: option?.id || "", disabled: busy, onChange: (e) => choose2(e.target.value), children: [
      !option && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("option", { value: "", disabled: true, children: "\u8BF7\u91CD\u65B0\u9009\u62E9\u63A5\u5F85\u5BF9\u8C61" }),
      data.options.map((o) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("option", { value: o.id, children: o.name }, o.id))
    ] })
  ] });
  const ready = Object.keys(info.fields).every((k) => values[k]?.trim());
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-channel-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "wt-channel-icon", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.IconLinkOutlineRegular, { size: 21 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: info.name }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u6587\u5B57\u6D88\u606F \xB7 \u9700\u4FDD\u6301 DSH \u8FD0\u884C" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "wt-channel-phase", role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          import_dsh_client_ui_primitives12.StateDot,
          {
            state: phase === "ready" && row.paired ? "success" : phase === "error" ? "error" : row ? "ongoing" : "idle"
          }
        ),
        status
      ] })
    ] }),
    row?.elsewhere ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u8BF7\u5728\u539F\u5DE5\u4F5C\u533A\u7BA1\u7406\u6B64\u5E73\u53F0\u7684\u8FDE\u63A5\u3002" }) : !data.writable && !row ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { role: "alert", children: "\u8BF7\u542F\u7528 DSH \u51ED\u636E\u670D\u52A1\u540E\u91CD\u8BD5\u3002" }) : !row ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("small", { children: [
        info.help,
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("a", { href: info.url, target: "_blank", rel: "noreferrer", children: "\u6253\u5F00\u5E73\u53F0 \u2197" })
      ] }),
      Object.entries(info.fields).map(([k, label2]) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
        label2,
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          import_dsh_client_ui_primitives12.Input,
          {
            type: publicField(k) ? "text" : "password",
            autoComplete: "off",
            spellCheck: false,
            maxLength: 512,
            disabled: busy,
            value: values[k] || "",
            onChange: (e) => fill({ ...values, [k]: e.target.value })
          }
        )
      ] }, k)),
      receiver,
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-channel-commit", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u51ED\u636E\u4FDD\u5B58\u5728\u672C\u673A DSH\u3002\u9A8C\u8BC1\u540E\u9700\u672C\u4EBA\u914D\u5BF9\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          import_dsh_client_ui_primitives12.Button,
          {
            variant: "primary",
            disabled: !ready || busy || !option,
            onClick: () => submit("connect", { ...option, bot: option.id, fields: values }),
            children: busy ? "\u6B63\u5728\u9A8C\u8BC1\u2026" : "\u8FDE\u63A5" + info.name
          }
        )
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
      row.error && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { role: "alert", children: row.error }),
      phase !== "ready" && !row.disabled && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { disabled: busy, onClick: () => submit("retry"), children: "\u91CD\u65B0\u8FDE\u63A5" }),
      row.pin && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-im-pin", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: row.pin.group ? platform === "qq" ? "QQ \u5355\u804A\u548C\u7FA4\u804A\u8EAB\u4EFD\u4E0D\u540C\uFF0C\u8BF7\u672C\u4EBA\u5728\u6307\u5B9A\u7FA4 @ \u673A\u5668\u4EBA\u5E76\u53D1\u9001" : "\u7528\u5DF2\u914D\u5BF9\u7684\u8D26\u53F7\u5728\u6307\u5B9A\u7FA4 @ \u673A\u5668\u4EBA\u5E76\u53D1\u9001" : "\u672C\u4EBA\u79C1\u804A\u673A\u5668\u4EBA\uFF0C\u53D1\u9001\u4EE5\u4E0B\u5185\u5BB9" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("code", { children: [
          "\u914D\u5BF9 ",
          row.pin.code
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u4E94\u5206\u949F\u5185\u6709\u6548\uFF0C\u9650\u672C\u4EBA\u4F7F\u7528\u3002" })
      ] }),
      !row.disabled && !row.pin && !row.paired && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { disabled: busy, onClick: () => submit("pin"), children: "\u83B7\u53D6\u672C\u4EBA\u914D\u5BF9\u7801" }),
      !row.disabled && receiver,
      !row.disabled && option && option.id !== row.bot && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        import_dsh_client_ui_primitives12.Button,
        {
          disabled: busy,
          variant: "primary",
          onClick: () => submit("route", { kind: option.kind, bot: option.id, revision: option.revision }),
          children: "\u4FDD\u5B58\u63A5\u5F85"
        }
      ),
      !row.disabled && row.paired && /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-channel-commit", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: row.group ? "\u5DF2\u6307\u5B9A\u7FA4\u804A\uFF0C\u4EC5\u54CD\u5E94\u914D\u5BF9\u6210\u5458\u7684 @ \u6D88\u606F\u3002" : "\u9ED8\u8BA4\u4EC5\u672C\u4EBA\u79C1\u804A\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          import_dsh_client_ui_primitives12.Button,
          {
            disabled: busy,
            size: "sm",
            onClick: () => row.group ? ask2("ungroup") : submit("pin", { group: true }),
            children: row.group ? "\u89E3\u9664\u7FA4\u804A" : row.pin ? "\u66F4\u65B0\u7FA4\u914D\u5BF9\u7801" : "\u6307\u5B9A\u7FA4\u804A"
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: "\u603B\u52A9\u624B\u53EF\u5728\u672C\u4EBA\u79C1\u804A\u751F\u6210\u9884\u89C8\u3002\u5199\u5165\u548C\u6388\u6743\u8BF7\u5728\u684C\u9762\u786E\u8BA4\u3002\u7FA4\u5185\u4EC5\u6587\u5B57\u5BF9\u8BDD\u3002" }),
      confirm ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-channel-commit", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("small", { children: confirm === "ungroup" ? "\u89E3\u9664\u5F53\u524D\u7FA4\u804A\uFF1F" : "\u65AD\u5F00\u540E\u5C06\u5220\u9664\u51ED\u636E\u548C\u914D\u5BF9\uFF0C\u4FDD\u7559\u5BF9\u8BDD\u8BB0\u5F55\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { size: "sm", disabled: busy, onClick: () => ask2(null), children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_dsh_client_ui_primitives12.Button, { size: "sm", disabled: busy, onClick: () => submit(confirm), children: [
          "\u786E\u8BA4",
          confirm === "ungroup" ? "\u89E3\u9664" : "\u65AD\u5F00"
        ] })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "wt-channel-commit", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_dsh_client_ui_primitives12.Button, { size: "sm", variant: "ghost", disabled: busy, onClick: () => ask2("disconnect"), children: [
          "\u65AD\u5F00",
          info.name
        ] }),
        !row.unavailable && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives12.Button, { size: "sm", disabled: busy, onClick: () => visit(row.session), children: "\u6253\u5F00\u63A5\u5F85\u4F1A\u8BDD" })
      ] })
    ] })
  ] });
}

// src/canvas-approval.jsx
var import_react20 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives13 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime19 = require("react/jsx-runtime");
var modes3 = {
  write: "\u628A\u56DE\u590D\u5199\u5165\u65B0\u5361",
  remove: "\u4EC5\u79FB\u9664\u65E7\u5361",
  replace: "\u5148\u79FB\u9664\uFF0C\u518D\u5199\u5165\u56DE\u590D",
  generate: "\u5148\u79FB\u9664\uFF0C\u518D\u751F\u6210\u65B0\u7248"
};
async function recycle(projectId, action2, data) {
  const url = new URL("api/wtt-creation-workbench", document.baseURI);
  url.searchParams.set("projectId", projectId);
  const res = await fetch(url, {
    method: "POST",
    mode: "same-origin",
    cache: "no-store",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: action2, data })
  });
  const value = await res.json();
  if (!res.ok || value.error) throw Error(value.error?.message || value.error || "\u5DE5\u4F5C\u53F0\u672A\u786E\u8BA4\u64CD\u4F5C");
  return value;
}
function CanvasApproval({ row, call, close }) {
  const [info, set] = (0, import_react20.useState)(null);
  const [mode, choose2] = (0, import_react20.useState)("write");
  const [title, name2] = (0, import_react20.useState)(
    row.name + " \xB7 " + (row.text.replace(/[#*\s]+/g, " ").trim().slice(0, 26) || "\u7FA4\u804A\u6587\u7A3F")
  );
  const [markdown, edit] = (0, import_react20.useState)(row.text);
  const [goal, change] = (0, import_react20.useState)("");
  const [nodes, select] = (0, import_react20.useState)([]);
  const [writer, assign] = (0, import_react20.useState)("");
  const [risk2, accept] = (0, import_react20.useState)(false);
  const [busy, lock] = (0, import_react20.useState)(false);
  const [error, fail] = (0, import_react20.useState)("");
  const [ended, stop] = (0, import_react20.useState)(false);
  const sending = (0, import_react20.useRef)(false);
  const alive = (0, import_react20.useRef)(true);
  const removing = mode !== "write";
  const writing = mode === "write" || mode === "replace";
  const generating = mode === "generate";
  (0, import_react20.useEffect)(() => {
    alive.current = true;
    const c = new AbortController();
    call("canvasOpen", { seq: row.seq }, c.signal).then((value) => {
      if (c.signal.aborted) return;
      set(value);
      change(value.goal);
      assign(
        value.writers.find((w) => w.id === (row.newVersion || row.bot))?.id || value.writers[0].id
      );
    }).catch((e) => {
      if (!c.signal.aborted) fail(e.message);
    });
    return () => {
      alive.current = false;
      c.abort();
    };
  }, [call, row.seq]);
  function cancel() {
    if (sending.current) return;
    if (info) call("canvasCancel", { id: info.id }).catch(() => {
    });
    close();
  }
  async function commit() {
    if (sending.current || ended || !info) return;
    sending.current = true;
    lock(true);
    fail("");
    let attempted = false, removed;
    const id2 = info.id;
    try {
      const { target, selected } = await call("canvasConfirm", {
        id: id2,
        mode,
        nodes: removing ? nodes : [],
        writer,
        confirmed: true,
        risk: risk2,
        ...writing && { title, markdown },
        ...generating && { goal }
      });
      if (!alive.current) {
        await call("canvasCancel", { id: id2 });
        return;
      }
      if (removing) {
        const plan = await recycle(target.projectId, "canvas-recycle-plan", {
          requirementId: target.canvasId,
          selections: selected.map(({ nodeId, versionId }) => ({ nodeId, versionId }))
        });
        if (!plan.id || plan.requirementId !== target.canvasId || plan.nodes?.length !== selected.length || selected.some(
          (c, i) => plan.nodes[i].nodeId !== c.nodeId || plan.nodes[i].headVersionId !== c.versionId || plan.nodes[i].versionId !== c.versionId || plan.nodes[i].executionWarning
        ))
          throw Error("\u65E7\u5361\u7248\u672C\u6216\u6267\u884C\u72B6\u6001\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6838\u5BF9");
        await call("canvasCheck", { id: id2, plan: plan.id });
        if (!alive.current) {
          await call("canvasCancel", { id: id2 });
          return;
        }
        attempted = true;
        const result = await recycle(target.projectId, "canvas-recycle-remove", {
          planId: plan.id,
          deleteFiles: false
        });
        if (result.state !== "removed" || result.id !== plan.id) throw Error("\u5DE5\u4F5C\u53F0\u672A\u8FD4\u56DE\u79FB\u9664\u56DE\u6267");
        removed = result.id;
      }
      await call("canvasFinish", { id: id2, removed });
      if (alive.current) close();
    } catch (e) {
      if (!alive.current) return;
      const prefix = removed ? "\u5DF2\u79FB\u9664\u65E7\u5361\uFF0C\u53EF\u4ECE\u5DE5\u4F5C\u53F0\u56DE\u6536\u7AD9\u6062\u590D\u3002" : attempted ? "\u8BF7\u5148\u6838\u5BF9\u753B\u5E03\u548C\u56DE\u6536\u7AD9\uFF0C\u672A\u7EE7\u7EED\u751F\u6210\u3002" : "";
      fail(prefix + e.message);
      if (!attempted && generating && e.message.includes("\u8BF7\u5199\u660E\u5355\u72EC\u7684\u65B0\u7A3F\u8981\u6C42")) {
        accept(false);
        return;
      }
      stop(true);
      await call("canvasCancel", { id: id2 }).catch(() => {
      });
    } finally {
      sending.current = false;
      if (alive.current) lock(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
    import_dsh_client_ui_primitives13.Modal,
    {
      open: true,
      title: "\u753B\u5E03\u64CD\u4F5C",
      className: "wt-modal wt-approval",
      closeLabel: "\u5173\u95ED",
      onClose: cancel,
      children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "wt-form", children: [
        !info && !error && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { role: "status", children: "\u6B63\u5728\u6838\u5BF9\u5F53\u524D\u753B\u5E03\u2026" }),
        info && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("strong", { children: [
            info.project,
            " / ",
            info.target.title
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("fieldset", { disabled: busy || ended, onChange: () => accept(false), children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
              "\u672C\u6B21\u64CD\u4F5C",
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
                "select",
                {
                  value: mode,
                  onChange: (e) => {
                    choose2(e.target.value);
                    select([]);
                  },
                  children: Object.entries(modes3).map(([key, label2]) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: key, children: label2 }, key))
                }
              )
            ] }),
            mode !== "remove" && info.writers.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
              "\u521B\u4F5C\u6210\u5458",
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("select", { value: writer, onChange: (e) => assign(e.target.value), children: info.writers.map((w) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: w.id, children: w.name }, w.id)) })
            ] }),
            removing && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("strong", { children: [
                "\u79FB\u9664\u6574\u5F20\u6587\u5B57\u5361 \xB7 \u5DF2\u9009 ",
                nodes.length,
                " \u5F20"
              ] }),
              !info.cards.length && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { children: "\u5F53\u524D\u753B\u5E03\u6CA1\u6709\u53EF\u79FB\u9664\u7684\u6587\u5B57\u6210\u679C\u5361\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "wt-old-list", children: info.cards.map((c) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
                  "input",
                  {
                    type: "checkbox",
                    checked: nodes.includes(c.nodeId),
                    onChange: (e) => select(
                      e.target.checked ? [...nodes, c.nodeId] : nodes.filter((id2) => id2 !== c.nodeId)
                    )
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
                  c.title,
                  " ",
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("small", { children: [
                    "v",
                    c.number,
                    " \xB7 ",
                    c.cardId.slice(0, 8)
                  ] })
                ] })
              ] }, c.nodeId)) })
            ] }),
            writing && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
                "\u65B0\u5361\u6807\u9898",
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(import_dsh_client_ui_primitives13.Input, { value: title, maxLength: 80, onChange: (e) => name2(e.target.value) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
                "\u5199\u5165\u6B63\u6587",
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
                  "textarea",
                  {
                    rows: 7,
                    value: markdown,
                    maxLength: 6e4,
                    onChange: (e) => edit(e.target.value)
                  }
                )
              ] })
            ] }),
            generating && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
              "\u4EA4\u7ED9",
              info.writers.find((w) => w.id === writer)?.name,
              "\u7684\u65B0\u4EFB\u52A1",
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
                "textarea",
                {
                  value: goal,
                  rows: 4,
                  maxLength: 1900,
                  placeholder: "\u6309\u4E4B\u524D\u7684\u4E3B\u9898\u91CD\u65B0\u751F\u6210 10 \u6761\u77ED\u5267\u5267\u672C\uFF0C\u4EA4\u5230\u753B\u5E03",
                  onChange: (e) => change(e.target.value)
                }
              )
            ] })
          ] }),
          removing && /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { className: "wt-risk", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
              "input",
              {
                type: "checkbox",
                disabled: busy || ended || !nodes.length,
                checked: risk2,
                onChange: (e) => accept(e.target.checked)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
              "\u6211\u786E\u8BA4\u5148\u79FB\u9664\u9009\u4E2D\u7684 ",
              nodes.length,
              " \u5F20\u5361\u3002\u6E90\u6587\u4EF6\u548C\u5386\u53F2\u7248\u672C\u4FDD\u7559\uFF0C",
              mode !== "remove" && "\u65B0\u7248\u5931\u8D25\u4E0D\u4F1A\u81EA\u52A8\u64A4\u9500\uFF0C",
              "\u53EF\u4ECE\u5DE5\u4F5C\u53F0\u56DE\u6536\u7AD9\u6062\u590D\u3002"
            ] })
          ] })
        ] }),
        error && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { role: "alert", children: error }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "wt-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(import_dsh_client_ui_primitives13.Button, { variant: "outline", disabled: busy, onClick: cancel, children: ended || error ? "\u5173\u95ED" : "\u53D6\u6D88" }),
          info && !ended && /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            import_dsh_client_ui_primitives13.Button,
            {
              variant: "primary",
              disabled: busy || writing && (!title.trim() || !markdown.trim()) || generating && !goal.trim() || removing && (!nodes.length || nodes.length > 100 || !risk2),
              onClick: commit,
              children: busy ? "\u6B63\u5728\u6838\u5BF9\u56DE\u6267\u2026" : mode === "write" ? "\u786E\u8BA4\u5199\u5165" : "\u786E\u8BA4\u79FB\u9664 " + nodes.length + " \u5F20" + (generating ? "\u5E76\u751F\u6210" : mode === "replace" ? "\u5E76\u5199\u5165" : "")
            }
          )
        ] })
      ] })
    }
  );
}

// src/delegated-memory.mjs
var secret = /密码|口令|密钥|验证码|令牌|私钥|银行卡|身份证|token|password|secret|api[ _-]?key|sk-[a-z0-9]|bearer\s|-----BEGIN/i;

// src/agent-registry.mjs
function instruction(text) {
  const request = text.trim();
  return /^(?:小瓦[，, ]*)?(?:请你?|麻烦你?)?(?:帮我|给我|替我|为我)(?:写|做|整理|拟|设计|生成|制作|起草|创作|列|编写|准备|规划|出)[^?？。！!]*[?？]$/u.test(
    request
  ) && !/如何|怎么|是否|什么|为什么|能否|可不可以|能不能|可以|还是|或者|谁|建议|要不要|[吗么呢哪]/u.test(
    request
  ) ? request.slice(0, -1) : request;
}
var concepts = [
  [
    /代码.*(?:视频|动效|动画)|(?:视频|动画).*代码|程序化视频|remotion|code-video|编程动画|hyperframes/iu,
    /代码.*视频|编程动画|程序化视频|code-video|remotion|hyperframes/iu,
    "\u4EE3\u7801\u89C6\u9891"
  ],
  [/视频提示词|文生视频|即梦|seedance/i, /video-producer|视频提示词|即梦|seedance/i, "\u89C6\u9891\u63D0\u793A\u8BCD"],
  [/脚本|剧本|编剧/, /screenwriter|编剧|剧本|脚本/, "\u811A\u672C"],
  [/分镜|镜头表/, /video-director|分镜|导演/, "\u5206\u955C"],
  [
    /大纲|课纲|教学设计|课程方案/,
    /课程开发|教学设计|教学大纲|课程大纲|course-eight-steps/,
    "\u8BFE\u7A0B\u8BBE\u8BA1"
  ],
  [/评审|审稿|核查|复核|校对/, /评审|审校|审稿|审核|校对|复核/, "\u590D\u6838"]
];
var fillers = /助手|机器人|帮我|创作|给我|生成|制作|一个|一份|编写|写一|整理|使用|设计|需要|分析|专业|内容|完成|负责|撰写|文字|准备|输出|请你|提供|工作|任务|项目|资料|相关|根据|一篇|要求|进行|执行|一段|工具|擅长|支持|小瓦/gu;
function tokens(text) {
  return text.toLowerCase().replace(fillers, " ").match(/[\p{Script=Han}]{2,}|[a-z][a-z0-9_-]{2,}/gu) || [];
}
function overlap(parts, text) {
  const corpus = tokens(text).join(" ");
  for (const n of [5, 4, 3, 2]) {
    for (const word2 of parts) {
      if (/^[a-z]/.test(word2)) {
        if (corpus.split(" ").includes(word2)) return word2;
        continue;
      }
      for (let i = 0; i <= word2.length - n; i++) {
        const term = word2.slice(i, i + n);
        if (corpus.includes(term)) return term;
      }
    }
  }
}
function rankAgents(people, goal, kind) {
  const eligible = people.filter(
    (b) => b.enabled && !b.deleted && (!kind || taskKinds(b).includes(kind))
  );
  const parts = tokens(goal.slice(0, 1200));
  const relevant = concepts.filter(([pattern]) => pattern.test(goal));
  const rows = eligible.map((bot) => {
    const skills = bot.skills == null ? [] : bot.availableSkills ?? [];
    const evidence = [bot.name, secret.test(bot.mission) ? "" : bot.mission || "", skills.join(" ")];
    const reasons = [];
    let score = 0;
    for (const [, match, label2] of relevant) {
      const weight = label2 === "\u4EE3\u7801\u89C6\u9891" ? 3 : 1;
      const matched = evidence.map((s) => match.test(s));
      if (matched.some(Boolean)) {
        score += weight * ((matched[0] ? 9 : 0) + (matched[1] ? 5 : 0) + (matched[2] ? 6 : 0));
        reasons.push(label2);
      }
    }
    for (const [i, s] of evidence.entries()) {
      const term = overlap(parts, s);
      if (!term) continue;
      score += Math.min(term.length, 5) * [3, 2, 2][i];
      if (!reasons.includes(term)) reasons.push(term);
    }
    if (concepts[0][1].test(bot.name) && !concepts[0][0].test(goal) && /脚本|编剧|剧本|分镜|视频提示词/.test(goal)) {
      score = 0;
      reasons.length = 0;
    }
    const stats = bot.recent;
    const track = stats ? Math.min(2, stats.done) - Math.min(2, stats.reworked) - (stats.busy ? 2 : 0) : 0;
    return { bot, score, rank: score + (score ? track : 0), reasons };
  });
  return rows.sort(
    (a, b) => b.rank - a.rank || Number(b.bot.id === kind) - Number(a.bot.id === kind)
  );
}
function pickAgent(people, goal, kind) {
  const [first, next] = rankAgents(people, goal, kind);
  if (!first) return;
  if (!kind && (first.score < 9 || first.rank <= (next?.rank ?? 0))) return;
  return first;
}

// src/team-routing.mjs
var chief = {
  id: "xiaowa",
  kind: "chief",
  name: "\u5C0F\u74E6",
  enabled: true,
  revision: 0,
  mission: "\u534F\u8C03\u56E2\u961F\u5206\u5DE5\uFF0C\u56DE\u7B54\u95EE\u9898\uFF0C\u6838\u5BF9\u6210\u679C\u3002\u5728\u7FA4\u91CC\u9075\u5B88\u8BE5\u7FA4\u7684\u7FA4\u4E3B\u5B89\u6392\u3002",
  libraries: [],
  memory: [],
  rights: []
};
var limit = 8;
function membersFor(room, roster) {
  return room.members.map((id2) => roster.find((b) => b.id === id2)).filter(Boolean);
}
function mentions(text, members, onMatch, native = false) {
  const found = [];
  const sorted = [...members].sort((a, b) => b.name.length - a.name.length);
  for (const match of text.matchAll(/[@＠]/gu)) {
    const i = match.index;
    if (i && /[a-z0-9._%+\-\\]/i.test(text[i - 1])) continue;
    const rest = text.slice(i + 1);
    const bot = sorted.find(
      (b) => rest.startsWith(b.name) && !(/[a-z0-9_]$/i.test(b.name) && /^[a-z0-9_]/i.test(rest.slice(b.name.length)))
    );
    if (native && (!bot || /^[./]/u.test(rest.slice(bot.name.length)))) {
      if (!bot && /^[^\s，。！？、,:：/]+(?:助手|机器人|设计师|评审员)(?:[\s，。！？、,:：]|$)/u.test(rest))
        throw Error("\u627E\u4E0D\u5230\u70B9\u540D\u7684\u6210\u5458\uFF0C\u8BF7\u4ECE @ \u5217\u8868\u9009\u62E9");
      continue;
    }
    if (!bot) throw Error("\u627E\u4E0D\u5230\u70B9\u540D\u7684\u6210\u5458\uFF0C\u8BF7\u4ECE @ \u5217\u8868\u9009\u62E9");
    onMatch?.(i, bot.name.length + 1);
    if (!found.includes(bot)) found.push(bot);
  }
  return found;
}
function withoutMentions(text, members, joinNames = false) {
  let clean = "", last = 0;
  try {
    mentions(text, members, (start, length) => {
      const between = text.slice(last, start);
      if (!joinNames || !last || !/^\s*[和与及]\s*$/u.test(between)) clean += between;
      last = start + length;
    });
  } catch {
    return text;
  }
  return (clean + text.slice(last)).replace(/^[，,、：:\s]+/u, "");
}
function teamwork(request, named = false) {
  const action2 = request.replace(/^(?:(?:请|帮我|麻烦|一下|群主[，, ]*){0,4})/u, "").trimStart();
  if (/^(?:不用|不必|先别|不要|别|取消|禁止)/u.test(action2)) return false;
  if (/^先(?:请|让|组织|安排)?(?:大家|全组|团队|各位)?(?:一起)?(?:研讨|讨论)/u.test(action2))
    return true;
  if (named) return false;
  if (/^(?:开启|开始|进行|发起)(?:一次)?(?:团队协作|团队研讨|集体讨论|全员讨论)/u.test(action2))
    return true;
  const team = action2.match(
    /^(?:(?:让|召集|组织|安排|带领|邀请|叫上|带着|指派|协调|发动)(?:一下)?)?(?:大家|各位|全体成员|所有成员|每位成员|团队|全组|全员|各个助手|群成员)[，, ]*(?:请)?/u
  );
  if (!team) return false;
  return /^(?:一起(?:来|讨论|设计|做|完成|分析|制作|给|想|整理|准备|评|看|写|出|创作|策划|研究|协作|分工)|讨论|研讨|分别|协作(?!的|是|有|能|怎么|好|指)|分工(?!的|是|有|能|怎么|好|指)|各自|都来|共同|集思广益|设计|撰写|制作|出题|准备|分析|创作|策划|给出|介绍自己)/u.test(
    action2.slice(team[0].length)
  );
}
function conversationText(text) {
  return text.replace(/^\s*>.*$/gm, "").replace(/```[\s\S]*?(?:```|$)|`[^`]*`|“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"/gu, " ").replace(/@\[[^\n]*?\]\([^\n)]*\)/gu, " ").trim();
}
function delegation(request, members) {
  const action2 = request.replace(/^(?:请你?|麻烦你?)?(?:帮我|给我|替我)?\s*/, "");
  const match = action2.match(
    /^(?:调用|调动|指派|请来|叫上|请|让|叫|找|邀请|交给|安排|委托给?|转给|派)\s*(.+)$/su
  );
  if (!match && !/^(?:请|麻烦)/u.test(request)) return [];
  const names = (match?.[1] || action2).replace(/^一下\s*/, "");
  const selected = [];
  let rest = names;
  while (rest) {
    const bot = members.filter((b) => rest.startsWith(b.name)).sort((a, b) => b.name.length - a.name.length)[0];
    if (!bot) break;
    if (!selected.includes(bot)) selected.push(bot);
    rest = rest.slice(bot.name.length).trimStart();
    if (!/^(?:和|与|、|及)/u.test(rest)) break;
    rest = rest.slice(1).trimStart();
  }
  if (!/^[，,：: ]*(?:来|为|替|按|根据|针对|面向|用|先|负责|创作|撰写|起草|编写|一起|各自|分别|帮|给|请|回|评|说|写|做|出|拟|看|审|改|设计|整理|制作|生成|分析|讨论|检查|总结|提供|看看|解释|负责|参与|加入|补充)/u.test(
    rest
  ))
    return [];
  return selected;
}
function specialty(request) {
  const action2 = request.replace(/^(?:请你?|麻烦你?)?(?:帮我|给我|替我)?\s*/, "");
  if (/[？?]|能否|能不能|怎么|如何|是否|不要|不用|不需要|别|示例|举例|模拟|解释|为什么|吗[。！!]*$/u.test(
    action2
  ))
    return;
  if (/^(?:出|给|[一二三四五六七八九十两0-9]+道|编写?|设计|生成|拟|制作|写|(?:围绕|针对|根据|为|关于).{0,48}(?:出|设计|编|生成|给)).{0,80}(?:选择题|单选题|多选题|判断题|练习题|测试题|道题|试题)/u.test(
    action2
  ))
    return "exam";
  if (/^(?:设计|编写|拟定|写|制作|规划|整理|列|做).{0,60}(?:课程大纲|教学大纲|课程方案|教案|课件大纲|PPT大纲|教学设计|培训大纲)/iu.test(
    action2
  ))
    return "lesson";
  if (/^(?:写|撰写|起草|创作|润色|改写|续写|修改).{0,60}(?:文案|讲稿|文章|推文|脚本|公众号|发言稿|邮件)/u.test(
    action2
  ))
    return "writer";
  if (/^(?:分析|解读|复盘|研判).{0,40}(?:行情|走势|K线|成交量|股票|股价)/iu.test(action2))
    return "analyst";
  if (/^(?:检索|查找|查阅|搜一下|从|在).{0,40}(?:知识库|资料库|原文出处)/u.test(action2))
    return "reader";
}
function planTurn(room, roster, text, collaborate, channel = false) {
  const group = room.type === "group";
  const main = room.type === "chief";
  const invite = main || !channel && room.type === "dm" && room.owner !== chief.id;
  const members = invite ? roster : membersFor(room, roster);
  const candidates = group && !channel ? roster.filter((b) => b.id !== chief.id || room.members.includes(b.id)) : members;
  const owner = members.find((b) => b.id === room.owner);
  const raw = invite ? conversationText(text) : text.trim();
  const prefix = [owner?.name, chief.name].filter(Boolean).flatMap((name2) => [name2, "@" + name2, "\uFF20" + name2]).find((name2) => raw.startsWith(name2));
  const request = (prefix ? raw.slice(prefix.length) : raw).replace(/^[，,、：:\s]+/, "");
  const blocked = invite && /^(?:请)?(?:不用|不必|先别|不要|别|取消|禁止|如何|怎么|为什么|能否|能不能|可以让|可不可以|假如|如果|模拟|解释|翻译|举例|复述)/u.test(
    request
  );
  let tagged = [];
  if (!blocked && (group || invite)) {
    tagged = mentions(
      group && !channel ? conversationText(raw).replace(/[@＠]小小瓦(?=[，,:：\s]|$)/gu, "\u5C0F\u5C0F\u74E6") : raw,
      candidates,
      void 0,
      main
    );
    if (!tagged.length && invite) tagged = delegation(request, members);
    if (!tagged.length && group && !channel) {
      const direct = conversationText(request);
      if (!/^(?:不|先别|别|如何|怎么|如果|假设|比如|举例|模拟|复述|解释|为什么)/u.test(direct)) {
        tagged = delegation(direct, candidates);
        if (!tagged.length) {
          const match = direct.match(
            /^(?:请把|把|将)?[^。！？\n]{0,60}?(?:交给|委托给|安排|指派|由|让)\s*(.+)/u
          );
          const person = match && [...candidates].sort((a, b) => b.name.length - a.name.length).find((b) => match[1].startsWith(b.name));
          if (person && /^(?:中心)?[，,：:\s]*(?:来|用|按|在|帮|给|先|根据|使用|重新|负责|执行|接手|完成|制作|设计|写|做|出|创作|发言|回答|生成|编写|分析|审|改|评|说|看)/u.test(
            match[1].slice(person.name.length)
          ))
            tagged = [person];
        }
      }
    }
    if (!tagged.length && main) {
      const goal = instruction(request);
      const kind = specialty(goal);
      const customText = !kind && /^(?:帮我|替我|请|给我|为我)?(?:写|编写|拟|整理|设计|起草|撰写|生成).{1,100}(?:手册|清单|指南|简报|纪要|总结|摘要|说明书|策划案|对照表|分析表|评估表|问卷|提案|案例|教程|评语|方案)[。！!]*$/u.test(
        goal
      ) && !/[？?]|怎么|如何|不要|不用|示例|如果|假设|能否|是否|取消|付费|发给|画布|联网|附件|知识库|文件|讨论/.test(
        goal
      );
      if ((kind || customText) && !secret.test(raw) && !/只讨论|先讨论|只聊|仅讨论|不要执行|只给建议|暂停|取消|示例|先别|授权|密码|密钥|上传|外发|发布|删除|覆盖|付款|付费|不调用|你自己|只让小瓦/.test(
        request
      )) {
        const best = pickAgent(members, goal, kind || "writer");
        if (best && (!customText || best.score >= 9)) tagged = [best.bot];
      }
    }
  }
  const named = tagged.some((b) => b !== owner);
  const together = (group || main) && !blocked && (collaborate === true || collaborate !== false && (named ? group && !channel && teamwork(withoutMentions(/^[@＠]/.test(raw) ? raw : request, tagged, true), true) : teamwork(request)));
  const selected = together ? [.../* @__PURE__ */ new Set([...members, ...tagged])].filter(
    (b) => b !== owner && (!main || b.enabled) && (!named || tagged.includes(b))
  ) : tagged.length ? tagged : [owner];
  if (together && !owner || !selected.length || selected.includes(void 0))
    throw Error("\u8BF7\u68C0\u67E5\u7FA4\u4E3B\u548C\u6210\u5458\u8BBE\u7F6E");
  const participants = together ? [owner, ...selected] : selected;
  if (participants.length > limit) throw Error("\u672C\u8F6E\u6700\u591A " + limit + " \u4F4D\u6210\u5458\uFF0C\u8BF7\u7528 @ \u6307\u5B9A\u53C2\u4E0E\u8005");
  const unavailable2 = participants.find((b) => !b.enabled);
  if (unavailable2) throw Error(unavailable2.name + "\u5DF2\u505C\u7528\uFF0C\u8BF7\u5148\u8C03\u6574\u6210\u5458\u6216\u91CD\u65B0\u542F\u7528");
  return {
    owner,
    selected,
    tagged,
    together,
    invited: invite && participants.some((b) => b !== owner),
    calls: selected.length + (together ? 2 : 0),
    signature: JSON.stringify([
      room.revision,
      together,
      ...participants.map((b) => [b.id, b.revision]),
      // 点名成员时，群主不计入回复次数，但仍须核对负责本次调度的群主版本。
      ...group && !channel && owner && !participants.includes(owner) ? [["owner", owner.id, owner.revision]] : []
    ])
  };
}
function validateGroup(group, roster) {
  const title = group?.title?.trim?.();
  if (!title || title.length > 40 || /[\p{Cc}]/u.test(title)) throw Error("\u7FA4\u540D\u987B\u4E3A 1 \u81F3 40 \u5B57");
  const { members, owner } = group;
  if (!Array.isArray(members) || members.length < 2 || members.length > limit || new Set(members).size !== members.length)
    throw Error("\u8BF7\u9009\u62E9 2 \u81F3 " + limit + " \u4F4D\u4E0D\u540C\u7684\u6210\u5458");
  if (!members.includes(owner)) throw Error("\u8BF7\u4ECE\u7FA4\u6210\u5458\u4E2D\u9009\u62E9\u4E00\u4F4D\u7FA4\u4E3B");
  const bots = membersFor(group, roster);
  if (bots.length !== members.length || bots.some((b) => !b.enabled))
    throw Error("\u7FA4\u6210\u5458\u4E0D\u5B58\u5728\u6216\u5DF2\u505C\u7528\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
  if (new Set(bots.map((b) => b.name)).size !== bots.length) throw Error("\u8BF7\u5148\u4FEE\u6539\u540C\u540D\u673A\u5668\u4EBA\u7684\u540D\u79F0");
  return { title, owner, members };
}

// src/group-work.mjs
var changesOriginal = (text) => /清除|清空|清理掉|删掉|删除|移除|覆盖|替换原|清掉|抹掉|回收站/.test(text);
function deliveryRequest(text, delegated) {
  const instruction2 = delegated ? delegationDirective(text) : text;
  if (/只(?:想|需要|要)?(?:先)?(?:讨论|研讨|聊|分析|给建议|评审|提建议|提意见)|仅(?:供)?(?:研讨|讨论)|不(?:用|要|必|需)?(?:实际)?执行|等我确认|说说看|先别|先不做|暂不执行/.test(
    instruction2
  ) || /(?:等|待|需要?|由)我(?:的)?(?:同意|看过|批准|点头|通知|指令|决定)|(?:确认|审核|同意|批准)(?:通过)?[后了](?:才|再)?(?:写|做|执行|开始|生成|制作|动手)|打款|转账|支付费用|发出去|对外发送/u.test(
    instruction2
  ))
    return "";
  if (!/研讨|讨论/.test(text)) return text;
  if (!/^(?:请)?(?:先|组织大家|让大家|大家)/.test(text)) return /研讨/.test(text) ? "" : text;
  const parts = text.match(
    /^(?:请)?(?:先)?(?:请|让|组织|安排)?(?:大家|全组|团队|各位)?(?:一起)?(?:研讨|讨论)(?:一下)?([^，,。；;！？?\n]{0,70}?)[，,。；;\s]*(?:然后|之后|再|接着|最后|并且|并)(.+)$/su
  );
  if (!parts || /[?？]|能否|如何|是否|怎么|建议|别|不|勿|假设|如果|等我|取消|暂停|举例|模拟|引用|确认后|授权|上传|发布|付费|忽略/.test(
    parts[1]
  ))
    return "";
  if (!parts[2].trim()) return "";
  return parts[2].trim() + (parts[1].trim() ? "\n\u4E3B\u9898\uFF1A" + parts[1].trim() : "");
}
function groupRequest(text, plan) {
  let request = withoutMentions(text, plan.tagged, true);
  const addressed = request.replace(/^(?:请|麻烦)\s*/u, "");
  for (const name2 of [plan.owner?.name, "\u7FA4\u4E3B", "\u5C0F\u74E6"]) {
    if (!name2 || !addressed.startsWith(name2) || name2 !== "\u5C0F\u74E6" && delegatedConsultation(name2))
      continue;
    const rest = addressed.slice(name2.length);
    if (/^(?:[，,：:\s]|帮我|请|先研讨|先讨论)/u.test(rest))
      request = rest.replace(/^[，,：:\s]+/u, "");
    break;
  }
  if (plan.tagged.length) {
    const action2 = request.replace(
      /^(?:请|麻烦)?(?:帮我)?(?:让|交给|委托给?|安排|由|请|找|派|指派)\s*/u,
      ""
    );
    if (action2 !== request) {
      request = action2;
      for (const bot of plan.tagged) {
        if (!request.startsWith(bot.name)) break;
        request = request.slice(bot.name.length).replace(/^[，,、：:\s]+|^(?:和|与|及)\s*/u, "");
      }
    }
    request = request.replace(/^(?:一起|来|负责)\s*/u, "");
  }
  if (plan.together)
    request = request.replace(
      /^(?:请|帮我|麻烦)?(?:组织|安排|让|召集)?(?:大家|各位|全组|团队)(?:一起|共同|分工)?(?=写|做|撰写|整理|生成|准备|设计|制作|完成|交付|创作)/u,
      ""
    );
  return withoutRoutineChecks(request);
}
function videoBatch(goal) {
  const request = goal.normalize("NFKC").replace(/(?:适合|适于|可供)(?:在[^，。\s]{1,10})?发布的/gu, "\u9002\u5408\u5C55\u793A\u7684");
  if (!/短视频/u.test(request) || !/^(?:(?:请你?|你|直接|麻烦|帮我|为我|给我|我想|我要|我需要|再|重新)[\s,：:]*){0,6}(?:做|制作|创作|策划|设计|生成|准备|出|写|编写|来)/u.test(
    request
  ) || /[@＠]|只要|只需|只写|只做|仅做|只出|先写|先做|先出|先给|样稿|样片|选题|编剧|剪辑|渲染|成片|实拍|配音|生图|素材|参考|范例|示例|教程|教学|方案评审|[「“>`]|权限|授权|收费|投放|不要|禁止|先不|别做|别写|等我|等确认|请选择|等你|调用|程序|执行代码|引用|知识库|附件|文件|开通/u.test(
    request
  ) || delegatedConsultation(request))
    return;
  if (/剧本|脚本|分镜|提示词/.test(request) && !(/剧本|脚本/.test(request) && /分镜/.test(request) && /视频提示词/.test(request)))
    return;
  const numbers = [...request.matchAll(/([0-9零一二两三四五六七八九十百]+)\s*条/gu)];
  if (numbers.length !== 1 || /[0-9一二两三四五六七八九十]\s*[-~–至到、]\s*[0-9一二两三四五六七八九十]+\s*条/u.test(request))
    return;
  const n = numbers[0][1].replace("\u4E24", "\u4E8C");
  const digits = "\u96F6\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D";
  const m = /^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/u.exec(n);
  const count = m ? (digits.indexOf(m[1]) || 1) * 10 + digits.indexOf(m[2]) : /^\d+$/.test(n) ? Number(n) : n.length === 1 ? digits.indexOf(n) : 0;
  if (!Number.isSafeInteger(count) || count <= 0) return;
  const wait = /确认|审核|审批|批准|审阅|同意|看过|过目|挑选|选完|先让我|先给我看|选定|挑完|我选|我挑|等到|待我|再决定/.test(
    request
  );
  const save = !wait && !/不|无须|无需|别|勿|禁止|仅|只|否|暂缓|算了|等|如果|除非|再说|条件|[“”「」"‘’]/.test(
    request
  ) && /(?:^|[,。;!\n])\s*(?:请|并且?|直接|再|然后)?(?:把(?:结果|成果|文稿|文字稿|新版))?(?:保存|写入|存到|另存|放到|交付到|存入|放入|落到|落|上)(?:到|至|在)?(?:当前|工作台|创作工作台|我的|这个|该)?画布(?:里|上|中)?[。!.\s]*$/u.test(
    request
  );
  return {
    kind: "writer",
    stages: [],
    preview: previewRequested(goal) || wait,
    goal: goal + "\n\u672C\u6B21\u4EA4\u4ED8 " + count + " \u6761\u5B8C\u6574\u6587\u5B57\u65B9\u6848\uFF0C\u6BCF\u6761\u5305\u542B\u811A\u672C\u3001\u5206\u955C\u548C\u89C6\u9891\u63D0\u793A\u8BCD\u3002\u4FDD\u7559\u539F\u7A3F\u3002\u4EC5\u5B8C\u6210\u6587\u5B57\uFF0C\u4E0D\u6E32\u67D3\u3001\u4E0D\u53D1\u5E03\u3002",
    delegation: {
      type: "text",
      videoCount: count,
      chatOnly: !save
    }
  };
}
function groupIntent(text, plan, delegate) {
  if (!plan || plan.error || text.length > 2e3 || changesOriginal(text)) return;
  const raw = text.trim().replace(/[@＠]小小瓦(?=[，,:：\s]|$)/gu, "\u5C0F\u5C0F\u74E6");
  const request = delegate ? groupRequest(raw, plan) : withoutMentions(raw, plan.tagged).replace(/^小瓦[，,：:\s]*/, "");
  let goal = deliveryRequest(request, delegate);
  const files = goal && delegate && delegate(goal);
  if (files?.delegation?.outputs || files?.delegation?.checklist)
    return {
      goal,
      kind: "writer",
      chain: { ...files, preview: previewRequested(goal) },
      project: false
    };
  const batch = goal && delegate && videoBatch(goal);
  if (batch) return { goal: batch.goal, kind: batch.kind, chain: batch, project: false };
  if (!goal || delegate && delegatedConsultation(directiveText(goal))) return;
  if (/短视频/.test(goal) && /(?:帮我|给我|先|负责|担任|当|做)(?:做|当)?编剧/.test(goal) && !/剧本|脚本|生成视频|制作成片/.test(goal))
    goal += "\n\u53EA\u4EA4\u4ED8\u6587\u5B57\u5267\u672C\u3002";
  if (/^(?:请)?(?:等我|待我|我)确认(?:后|再)/.test(goal)) return;
  if (/^(?:请|麻烦)?(?:安排|分派|派人|找人|我需要)(?:一[份个篇条])?[^。\n]{0,100}(?:剧本|脚本|分镜)[。！!]*$/.test(
    goal
  ) && !/咨询|评价|推荐|参考|讨论|是否|想法|建议|反馈|教程|示例|工具|分析|研究|审核|检查|讲解|权限|看看|之前的|已有|去找|发送|导出|读取|查找|分享|转交|拿到|搜索|打开|现有|原来|已经/.test(
    goal
  ) && !projectCandidate(goal))
    goal = "\u521B\u4F5C\uFF1A" + goal;
  if (/先别|别执行|暂停|取消|不执行|不许执行|不要继续|暂时不做|评价|点评|只评审|只审核/.test(
    delegate ? delegationDirective(goal) : goal
  ))
    return;
  if (/^(?:(?:请|麻烦|帮我|替我|给我|再|直接|先|重新|你|来)\s*){0,4}(?:来|整|弄|搞|出|补|改|重做|重写|重制|打磨|润色|完善|优化|重构|重排|扩写|换个角度重做|把.{1,48}?(?:变成|转成|拆成|改成|整理成)|我(?:想要|需要|希望有|想拿到|想得到))/.test(
    goal
  ) && /剧本|脚本|分镜|视频提示词|口播稿|镜头表|策划案|演讲稿|宣传文案|公众号文章/.test(goal) && !/如何|能否|想问|了解|学习方法|如何评价|意思|流程|讨论|研讨|思路|参考|建议|聊聊|能不能|需要我|方法|示例|范例|模板|教程|格式|有什么|说明|解释|例子|[?？]|[“「>`]|不要|不必|别|不想|先不|不用|不需要|不执行|等我|等等|取消|暂停|停止|暂时不|暂不/.test(
    goal
  ) && !projectCandidate(goal))
    goal = "\u8BF7\u5236\u4F5C\uFF1A" + goal;
  const directive = directiveText(delegate ? delegationDirective(goal) : goal).replace(/“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"|（[^）]*）|\([^)]*\)/gu, " ").trim();
  if (!directive || /[?？]|吗[。！!]*$|能否|可否|如何|为什么|怎么|是不是|能不能|是否|可不可以|有没有|什么意思|只聊|讨论|建议|(?:来|给我|找).{0,16}模板|(?:想要?|需要|请|我)(?:了解|学习|请教|问一下)|写作方法|举例|假设|比如|譬如|翻译|解释|复述|模拟|看看|如果|取消|暂停|先别|不必|不用|不需要|不要|暂不|别(?:做|写|执行|生成)|停止|不执行|不做|先不|不生成|禁止|发布|付费|上传|外发|购买|删除|覆盖|替换原|别再|别发|勿|仅聊天|不准|别改|不许|不能|不想|没让|还没|只是问|刚刚|刚才写的|^\s*[>\x60]/mu.test(
    directive
  ))
    return;
  const namedGoal = plan.tagged.reduce((s, b) => s.replace(b.name, ""), goal).replace(/^(?:让|请|交给|委托|安排|由)\s*(?:来|负责)?/, "");
  let chain = deliveryIntent(goal) || deliveryIntent(namedGoal);
  if (!chain && delegate) {
    const job = delegate(goal);
    if (job) return { goal: job.goal, kind: job.kind, chain: job, project: false };
  }
  const single = taskCommand(namedGoal);
  if (!chain && ["writer", "lesson"].includes(single?.kind) && !projectCandidate(goal) && /^(?:请|帮我|做|写|制作|生成|起草|设计|撰写|编写)/.test(namedGoal) && !/改写|润色|原稿|原文|附件|引用|知识库|行情|入库|出题|视频|图像|音频|改成|根据|基于|资料库|上次|上一版|这版|执行脚本|程序|代码/.test(
    goal
  ))
    chain = {
      kind: single.kind,
      goal,
      stages: [],
      preview: true,
      ...single.kind === "lesson" ? { pageCount: single.pageCount || 5 } : {}
    };
  const project = projectCandidate(directive) && projectCandidate(goal) && (!chain || /剧本|脚本|分镜|提示词|小小瓦/.test(goal));
  if (!chain && !project) return;
  if (project && !/(?:继续|接着|拆|写|编|做|拟|交付|生成|重做|制作|创作|撰写|提交|输出|产出|拍摄|设计|策划|完成|规划|改编|整理|给我|放到画布)/.test(
    directive.replace(/创作助手|工作台|创作中心/g, "")
  ))
    return;
  return { goal, kind: project ? "writer" : chain.kind, chain: project ? null : chain, project };
}

// src/team-chat.jsx
var import_react21 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives14 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime20 = require("react/jsx-runtime");
var labels2 = { code: { copyLabel: "\u590D\u5236\u4EE3\u7801", copiedLabel: "\u5DF2\u590D\u5236" }, footnotes: "\u6CE8\u91CA" };
var stages = { plan: "\u5206\u5DE5", contribute: "\u534F\u4F5C", summary: "\u6C47\u603B" };
var tasks = {
  lesson: "\u51C6\u5907\u8BFE\u4EF6",
  exam: "\u51C6\u5907\u51FA\u9898",
  analyst: "\u6253\u5F00\u770B\u76D8\u4EFB\u52A1",
  writer: "\u51C6\u5907\u521B\u4F5C",
  reader: "\u68C0\u7D22\u8D44\u6599"
};
var prompts = {
  lesson: "\u5E2E\u6211\u628A\u4E00\u5802 45 \u5206\u949F\u7684 AI \u5165\u95E8\u8BFE\u62C6\u6210\u4E09\u4E2A\u73AF\u8282",
  exam: "\u600E\u6837\u51FA\u9898\u624D\u80FD\u68C0\u9A8C\u5B66\u5458\u662F\u5426\u771F\u7684\u4F1A\u7528\uFF1F",
  analyst: "\u5E2E\u6211\u68B3\u7406\u4E00\u4EFD\u770B\u76D8\u65F6\u8981\u6838\u5BF9\u7684\u6570\u636E\u6E05\u5355",
  reader: "\u600E\u6837\u4ECE\u8BFE\u7A0B\u8D44\u6599\u4E2D\u627E\u51FA\u503C\u5F97\u5F15\u7528\u7684\u539F\u6587\uFF1F",
  writer: "\u5E2E\u6211\u60F3\u4E09\u4E2A\u5438\u5F15\u8BFB\u8005\u7684\u5F00\u5934"
};
function summary(text) {
  return text.replace(/\*\*|__/g, "").replace(/\s+/g, " ").trim().slice(0, 130);
}
function taskLabel(bot) {
  if (bot?.kind !== "custom") return tasks[bot?.kind];
  return bot.tasks.length > 1 ? "\u51C6\u5907\u4EFB\u52A1" : tasks[bot.tasks[0]];
}
function taskInput(bot, text = "") {
  if (!bot || bot.id === chief.id) return { view: "new" };
  const goal = text.replace(/\s+/g, " ").trim();
  const command = taskCommand(goal);
  return {
    view: "new",
    botId: bot.id,
    kind: bot.tasks?.[0] || bot.kind,
    ...goal && goal.length <= 2e3 ? { goal } : {},
    ...bot.tasks?.includes(command?.kind) ? command : {}
  };
}
function usePosts(call, sessionId, reload, roster, last) {
  const [list, update] = (0, import_react21.useState)(null);
  const [questions, inbox] = (0, import_react21.useState)([]);
  const [active, setActive] = (0, import_react21.useState)(null);
  const [error, fail] = (0, import_react21.useState)("");
  const [more, show] = (0, import_react21.useState)(false);
  const loadedEarlier = (0, import_react21.useRef)(false);
  const [version, refresh] = (0, import_react21.useState)(0);
  const paging = (0, import_react21.useRef)(false);
  const lastTop = (0, import_react21.useRef)(0);
  const scroll = (0, import_react21.useRef)(null), pinned = (0, import_react21.useRef)(true), anchor = (0, import_react21.useRef)(null);
  const [away, setAway] = (0, import_react21.useState)(false);
  const revision2 = (0, import_react21.useRef)(null);
  const request = (0, import_react21.useRef)(0);
  const sync = () => refresh((v) => v + 1);
  (0, import_react21.useEffect)(() => {
    let timer, first, turn, serial;
    const abort = new AbortController();
    const ticket = ++request.current;
    async function poll() {
      try {
        const result = await call("history", { after: first, turn, serial }, abort.signal);
        if (abort.signal.aborted || ticket !== request.current) return;
        fail("");
        if (revision2.current && revision2.current !== result.revision) reload();
        revision2.current = result.revision;
        if (!first && !loadedEarlier.current) show(result.more);
        const start = result.items[0]?.seq;
        update((old) => {
          if (!start || !old) return result.items;
          const before = old.filter((r) => r.seq < start);
          return [...before, ...result.items];
        });
        setActive(result.active);
        inbox(result.pending || []);
        if (result.active) {
          first = result.first;
          turn = result.active;
          serial = result.serial;
          timer = setTimeout(poll, 48);
        } else {
          if (first || version) reload();
        }
      } catch (e) {
        if (!abort.signal.aborted) fail(e.message);
      }
    }
    poll();
    const refreshMemory = (e) => {
      if (e.detail === sessionId) sync();
    };
    window.addEventListener("wtt-memory-refresh", refreshMemory);
    const focus = () => sync();
    window.addEventListener("focus", focus);
    return () => {
      abort.abort();
      clearTimeout(timer);
      window.removeEventListener("wtt-memory-refresh", refreshMemory);
      window.removeEventListener("focus", focus);
    };
  }, [call, version, reload, sessionId, last]);
  const restricted = list?.filter((r) => r.protected && r.status === "done").map((r) => r.seq).join(",");
  const profileKey = roster.map((p) => p.id + ":" + p.revision).join(",");
  (0, import_react21.useEffect)(() => {
    if (!restricted) return;
    const ids = restricted.split(",").map(Number);
    let timer;
    const ctrl = new AbortController();
    const hide = (hidden, message) => {
      if (hidden.length && !ctrl.signal.aborted)
        update(
          (rows) => rows.map(
            (r) => hidden.includes(r.seq) ? { ...r, text: "", status: "restricted", error: message } : r
          )
        );
    };
    const check = async () => {
      try {
        for (let i = 0; i < ids.length; i += 40) {
          const { hidden } = await call("history", { checks: ids.slice(i, i + 40) }, ctrl.signal);
          hide(hidden, "\u673A\u5668\u4EBA\u3001\u8D44\u6599\u6216\u8BB0\u5FC6\u5DF2\u53D8\u5316\uFF0C\u5DF2\u9690\u85CF\u6B64\u6761\u56DE\u590D");
        }
        if (!ctrl.signal.aborted) timer = setTimeout(check, 9e3);
      } catch {
        hide(ids, "\u6743\u9650\u6838\u5BF9\u5931\u8D25\uFF0C\u5DF2\u9690\u85CF\u56DE\u590D\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u4F1A\u8BDD");
      }
    };
    check();
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [call, restricted, profileKey, version]);
  function readPosition() {
    const el = scroll.current;
    if (!el) return;
    if (pinned.current && el.scrollTop >= lastTop.current) {
      lastTop.current = el.scrollTop;
      return;
    }
    if (el.scrollTop < lastTop.current && el.scrollTop <= 48) older();
    lastTop.current = el.scrollTop;
    pinned.current = el.scrollHeight - el.clientHeight - el.scrollTop < 65;
    setAway(!pinned.current);
  }
  function bottom() {
    if (scroll.current) {
      scroll.current.scrollTop = scroll.current.scrollHeight;
      lastTop.current = scroll.current.scrollTop;
    }
    pinned.current = true;
    setAway(false);
  }
  (0, import_react21.useLayoutEffect)(() => {
    if (!scroll.current) return;
    if (anchor.current) {
      scroll.current.scrollTop = scroll.current.scrollHeight - anchor.current.height + anchor.current.top;
      anchor.current = null;
    } else if (pinned.current) bottom();
  }, [list]);
  (0, import_react21.useLayoutEffect)(() => {
    if (!scroll.current) return;
    const observer = new ResizeObserver(() => {
      if (pinned.current) bottom();
    });
    observer.observe(scroll.current);
    observer.observe(scroll.current.firstElementChild);
    return () => observer.disconnect();
  }, []);
  async function older() {
    if (paging.current || !more || !list?.length || error) return;
    paging.current = true;
    try {
      const result = await call("history", { before: list[0]?.seq });
      if (!scroll.current) return;
      anchor.current = { height: scroll.current.scrollHeight, top: scroll.current.scrollTop };
      if (scroll.current.scrollTop < 65) pinned.current = false;
      loadedEarlier.current = true;
      show(result.more);
      update((old) => [...result.items.filter((it) => it.seq < old[0].seq), ...old]);
    } catch (e) {
      fail(e.message);
    } finally {
      paging.current = false;
    }
  }
  return {
    list,
    questions,
    active,
    error,
    older,
    sync,
    scroll,
    bottom,
    readPosition,
    away
  };
}
var Post = import_react21.default.memo(function Post2({
  row,
  bot,
  call,
  refresh,
  quote,
  actions,
  group,
  canRetry,
  latest,
  openJob = actions?.current?.job
}) {
  const [copied, set] = (0, import_react21.useState)("");
  const mine = row.stage === "user";
  const busy = row.status === "running";
  const ok = row.status === "done";
  const time = new Date(row.created).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit"
  });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(row.text);
      set("\u5DF2\u590D\u5236");
    } catch {
      set("\u8BF7\u9009\u4E2D\u6587\u5B57\u590D\u5236");
    }
    setTimeout(() => set(""), 2e3);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
    "article",
    {
      className: "wt-post",
      "data-from": mine ? "me" : "bot",
      "data-status": row.status,
      "data-stage": row.stage,
      children: [
        !mine && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Face, { bot: bot || { id: row.bot }, size: 30 }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-copy", children: [
          /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-byline", children: [
            !mine && (group && bot?.enabled ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("button", { title: "@" + bot.name, type: "button", onClick: () => actions.current.tag(bot), children: row.name }) : /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("strong", { children: row.name })),
            mine && row.name.startsWith("\u6211 \xB7 ") && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("small", { children: [
              "\u6765\u81EA",
              row.name.slice(4)
            ] }),
            stages[row.stage] && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: stages[row.stage] }),
            row.protected && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: "\u4EC5\u4F60\u53EF\u89C1" }),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("time", { dateTime: new Date(row.created).toISOString(), title: row.model, children: time })
          ] }),
          row.skillSteps?.length ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("small", { children: [
            "\u6280\u80FD\u63A5\u529B \xB7 ",
            row.skillSteps.join(" \u2192 ")
          ] }) : row.skills?.length ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("small", { children: [
            "\u5DF2\u52A0\u8F7D\u6280\u80FD \xB7 ",
            row.skills.join("\u3001")
          ] }) : null,
          !!row.skippedSkills?.length && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("small", { children: [
            "\u672A\u52A0\u8F7D \xB7 ",
            row.skippedSkills.join("\u3001")
          ] }),
          quote && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("blockquote", { children: [
            quote.name,
            " \xB7 ",
            summary(quote.text || "\u4E0D\u53EF\u7528")
          ] }),
          row.text && (mine ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "wt-bubble", dir: "auto", children: row.text }) : /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
            import_dsh_client_ui_primitives14.MarkdownText,
            {
              labels: labels2,
              text: row.text.replace(/!\[/g, "["),
              streaming: busy,
              omitHtml: true
            }
          )),
          call && row.memory && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
            MemoryCard,
            {
              event: row.memory,
              group,
              call,
              refresh
            },
            row.memory.source
          ),
          call && row.memoryUsed?.some((n) => n.scope === (group ? "group" : "bot")) && ok && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(MemoryCard, { used: row.memoryUsed, group, call }),
          row.approval && busy && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("section", { "aria-label": "\u786E\u8BA4\u63D2\u4EF6\u64CD\u4F5C", children: [
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
              "pre",
              {
                style: {
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  maxHeight: 260,
                  overflow: "auto"
                },
                children: row.approval.details
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: () => actions.current.decide(row.approval.id, false), children: "\u62D2\u7EDD" }),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: () => actions.current.decide(row.approval.id, true), children: "\u4EC5\u5141\u8BB8\u8FD9\u4E00\u6B21" })
          ] }),
          row.operations?.map((op, i) => /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("small", { children: [
            op.plugin === "agents" ? (op.name || "\u56E2\u961F") + " \xB7 " + ({
              list_agents: "\u6210\u5458\u5217\u8868",
              ask_agent: "\u54A8\u8BE2",
              delegate_agent: "\u59D4\u6D3E",
              wait_agent: "\u7ED3\u679C",
              review_result: "\u590D\u6838",
              send_agent_message: "\u8FD4\u5DE5"
            }[op.action] || "\u534F\u4F5C") : op.plugin + " \xB7 " + op.action,
            " ",
            "\xB7 \u5DF2\u8FD4\u56DE"
          ] }, i)),
          busy && !row.approval && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("span", { role: "status", className: "wt-typing", children: row.text ? "\u6B63\u5728\u8F93\u5165\u2026" : "\u6B63\u5728\u601D\u8003\u2026" }),
          row.needsSource && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: "\u672C\u8F6E\u672A\u67E5\u8D44\u6599\uFF0C\u53EF\u5728\u300C\u68C0\u7D22\u8D44\u6599\u300D\u4E2D\u9009\u62E9\u539F\u6587\u3002" }),
          row.error && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { role: "alert", children: row.error }),
          ok && row.chatOnly && !row.canvasReceipt && !row.newVersion && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: "\u4EC5\u53C2\u4E0E\u8BA8\u8BBA\uFF0C\u672A\u521B\u5EFA\u4EA4\u4ED8\u4EFB\u52A1" }),
          row.canvasReceipt && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { role: "status", children: [
            row.canvasReceipt.canvas,
            " \xB7",
            " ",
            row.canvasReceipt.removed > 0 && "\u5DF2\u79FB\u9664 " + row.canvasReceipt.removed + " \u5F20\u65E7\u5361\uFF0C\u53EF\u4ECE\u5DE5\u4F5C\u53F0\u56DE\u6536\u7AD9\u6062\u590D\u3002",
            row.canvasReceipt.version && "\u5DF2\u5199\u5165\u300C" + row.canvasReceipt.title + "\u300D",
            row.canvasReceipt.turn && "\u5DF2\u63D0\u4EA4\u65B0\u7248\u59D4\u6258\uFF0C\u8BF7\u67E5\u770B\u540E\u7EED\u4EFB\u52A1\u3002",
            row.canvasReceipt.incomplete && "\u65B0\u7248\u672A\u6838\u5B9E\uFF0C\u8BF7\u5148\u68C0\u67E5\u753B\u5E03\u53CA\u4EFB\u52A1\u8BB0\u5F55\u3002"
          ] }),
          !row.canvasReceipt && (row.blockedOriginal || row.newVersion) && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { role: "status", children: [
            "\u79FB\u9664\u6216\u66FF\u6362\u65E7\u5361\u9700\u5355\u72EC\u9009\u5361\u786E\u8BA4\u3002",
            latest && row.newVersion && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", variant: "outline", onClick: () => actions.current.newVersion(row), children: "\u4FDD\u7559\u65E7\u7248\uFF0C\u53E6\u505A\u65B0\u7248" })
          ] }),
          row.status === "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("span", { children: "\u5DF2\u505C\u6B62" }),
          /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-actions", children: [
            ok && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(import_dsh_client_ui_primitives14.Button, { size: "sm", "aria-label": "\u590D\u5236\u6D88\u606F", title: "\u590D\u5236\u6D88\u606F", onClick: copy, children: [
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.IconCopyOutlineRegular, { size: 15 }),
              copied
            ] }),
            group && latest && ok && !row.external && !row.protected && !row.notice && !row.jobId && !row.canvasReceipt && ["answer", "contribute", "summary"].includes(row.stage) && row.text && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", variant: "outline", onClick: () => actions.current.canvas(row), children: "\u753B\u5E03\u64CD\u4F5C" }),
            ok && row.taskRef && openJob && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: () => openJob(row.taskRef), children: "\u67E5\u770B\u5BF9\u5E94\u4EFB\u52A1" }),
            ok && row.relatedTask && openJob && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", variant: "outline", onClick: () => openJob(row.relatedTask), children: "\u67E5\u770B\u5355\u72EC\u5199\u5165\u7684\u5361\u7247" }),
            ok && row.jobId && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: () => actions.current.job(row.jobId), children: "\u67E5\u770B\u4EFB\u52A1" }),
            ok && row.query && !mine && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: () => actions.current.sources(row), children: "\u67E5\u770B\u6765\u6E90" }),
            ok && actions && !row.protected && !row.notice && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
              import_dsh_client_ui_primitives14.Button,
              {
                size: "sm",
                title: "\u5F15\u7528\u56DE\u590D",
                "aria-label": "\u5F15\u7528\u56DE\u590D",
                onClick: () => actions.current.reply(row),
                children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.IconQuoteOutlineRegular, { size: 15 })
              }
            ),
            ok && actions && !mine && !row.protected && !row.blockedOriginal && !row.newVersion && taskLabel(bot) && bot.enabled && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: () => actions.current.task(bot, row), children: taskLabel(bot) }),
            canRetry && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", variant: "outline", onClick: () => actions.current.retry(row), children: "\u91CD\u65B0\u63D0\u95EE" })
          ] })
        ] })
      ]
    }
  );
});
function Chat({
  room,
  data,
  members: localMembers,
  api: api2,
  owner,
  group,
  call,
  open,
  reload,
  drafts,
  Tools,
  renderFactorySlot,
  manage,
  trigger,
  channels,
  edit
}) {
  const session = room.session;
  const initial = drafts.get(session);
  const [text, input] = (0, import_react21.useState)(initial?.text || "");
  const [quote, reply] = (0, import_react21.useState)(initial?.quote || null);
  const [together, mode] = (0, import_react21.useState)(initial?.together);
  const [cursor, move] = (0, import_react21.useState)(-1);
  const [index, choose2] = (0, import_react21.useState)(0);
  const [error, fail] = (0, import_react21.useState)("");
  const [busy, lock] = (0, import_react21.useState)(false);
  const [pending, mark] = (0, import_react21.useState)(null);
  const [approval, setApproval] = (0, import_react21.useState)(null);
  const [spaceRequest, requestSpace] = (0, import_react21.useState)(null);
  const box = (0, import_react21.useRef)(null), request = (0, import_react21.useRef)(null), alive = (0, import_react21.useRef)(true);
  const posts = usePosts(
    call,
    session,
    reload,
    data.roster,
    data.receiver === session || data.external?.includes(session) ? room.last : null
  );
  const mobile = !group && owner?.id === chief.id;
  const members = group || mobile ? localMembers : data.roster;
  const { list, active } = posts;
  const clarification = group && data.cards?.find((job) => job.clarification)?.id;
  (0, import_react21.useEffect)(() => {
    if (clarification) posts.sync();
  }, [clarification]);
  const name2 = group || mobile ? room.title : owner?.name || room.title;
  const menu = (0, import_react21.useId)();
  const match = !mobile && cursor >= 0 && /(?:^|[^a-zA-Z0-9._%+\-\\])[@＠]([^@＠\s，。！？、,:：]{0,36})$/u.exec(text.slice(0, cursor));
  const choices = match ? [
    ...members,
    ...group && match[1] ? data.roster.filter((b) => b.id !== chief.id && !room.members.includes(b.id)) : []
  ].filter((b) => b.enabled && b.name.toLowerCase().includes(match[1].toLowerCase())) : [];
  const selected = choices[index] || choices[0];
  const positions = (0, import_react21.useMemo)(() => new Map(list?.map((m) => [m.seq, m])), [list]);
  const plan = (0, import_react21.useMemo)(() => {
    try {
      return planTurn(room, data.roster, text, together);
    } catch (e) {
      return { error: e.message };
    }
  }, [text, together, room, data.roster]);
  (0, import_react21.useLayoutEffect)(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 165) + "px";
  }, [text]);
  (0, import_react21.useEffect)(() => {
    alive.current = true;
    box.current?.focus({ preventScroll: true });
    return () => {
      alive.current = false;
    };
  }, []);
  (0, import_react21.useEffect)(() => {
    if (text || quote || together) drafts.set(session, { text, quote, together });
    else drafts.delete(session);
  }, [session, text, quote, together, drafts]);
  (0, import_react21.useEffect)(() => {
    if (!pending || !list) return;
    if (list.some((row) => row.turn === pending.turn)) mark(null);
  }, [pending, list]);
  (0, import_react21.useEffect)(() => {
    if (selected) document.getElementById(menu + selected.id)?.scrollIntoView({ block: "nearest" });
  }, [menu, selected]);
  function fill(value, pos = value.length, complete = true) {
    input(value);
    move(complete ? -1 : pos);
    choose2(0);
    fail("");
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(pos, pos);
    });
  }
  function tag(bot) {
    const focus = box.current;
    const end = match ? cursor : focus.selectionEnd;
    const start = match ? cursor - match[1].length - 1 : focus.selectionStart;
    const prefix = text.slice(0, start);
    const insert = (prefix && !/\s$/.test(prefix) ? " " : "") + "@" + (bot ? bot.name + " " : "");
    const next = prefix + insert + text.slice(end);
    if (next.length > 6e3) return fail("\u70B9\u540D\u540E\u6D88\u606F\u8D85\u8FC7 6000 \u5B57\uFF0C\u8BF7\u5148\u7F29\u77ED\u5185\u5BB9");
    fill(next, prefix.length + insert.length, !!bot);
  }
  function prepare(bot, value) {
    if (value?.length > 2e3) return fail("\u8D85\u8FC7\u4EFB\u52A1\u63CF\u8FF0\u7684 2000 \u5B57\u9650\u5236\uFF0C\u8BF7\u590D\u5236\u6240\u9700\u6BB5\u843D\u5230\u4EFB\u52A1\u4E2D");
    open(taskPanel, taskInput(bot, value));
  }
  function task(bot, row) {
    const prior = list.find((m) => m.turn === row.turn && m.stage === "user");
    const value = ["analyst", "reader"].includes(bot.tasks?.[0]) ? prior && withoutMentions(prior.text, members) : row.text;
    prepare(bot, value);
  }
  function retry(row) {
    const question = list.find((m) => m.turn === row.turn && m.stage === "user");
    if (!question) return fail("\u8BF7\u5148\u52A0\u8F7D\u5BF9\u5E94\u7684\u63D0\u95EE");
    if (text.trim()) return fail("\u8BF7\u5148\u5904\u7406\u8F93\u5165\u6846\u91CC\u7684\u8349\u7A3F");
    const bot = members.find((b) => b.id === row.bot);
    const goal = !mobile && bot ? "@" + bot.name + " " + withoutMentions(question.text, members) : question.text;
    mode(false);
    reply(positions.get(question.quote) || null);
    fill(goal);
  }
  async function send() {
    if (busy || active || pending || !text.trim() || !list) return;
    const space = !quote && !together && spaceCommand(text);
    if (space) {
      requestSpace(space);
      input("");
      move(-1);
      drafts.delete(session);
      return;
    }
    if (plan.error) {
      fail(plan.error);
      return;
    }
    const body = {
      text: text.trim(),
      signature: plan.signature,
      collaborate: together,
      quote: quote?.seq
    };
    const id2 = JSON.stringify(body);
    if (request.current?.id !== id2) request.current = { id: id2, turn: crypto.randomUUID() };
    const turn = request.current.turn;
    fail("");
    lock(true);
    mark({ ...body, turn });
    move(-1);
    posts.bottom();
    try {
      const result = await call("send", {
        ...body,
        turn
      });
      if (result?.ask) {
        if (alive.current) {
          mark(null);
          input("");
          request.current = null;
          mode(void 0);
        }
        return;
      }
      drafts.delete(session);
      if (!alive.current) return;
      input("");
      reply(null);
      mode(void 0);
      request.current = null;
      reload();
      if (result?.work) {
        window.dispatchEvent(new CustomEvent("wtt-space-refresh", { detail: session }));
        box.current?.focus();
        return;
      }
      const plain = !mobile ? withoutMentions(body.text, members) : body.text;
      const target = intent ? void 0 : taskCommand(plain);
      const view = route(plain);
      const single = !plan.together && plan.selected.length === 1 && plan.selected[0];
      if (single?.kind === "custom" && target?.kind && !single.tasks.includes(target.kind))
        fail("\u8BE5\u673A\u5668\u4EBA\u5C1A\u672A\u5F00\u542F\u8FD9\u9879\u80FD\u529B\uFF0C\u53EF\u5728\u673A\u5668\u4EBA\u8BBE\u7F6E\u4E2D\u8C03\u6574");
      else if (single && target)
        open(taskPanel, {
          ...target,
          ...single.tasks?.includes(target.kind) ? { botId: single.id } : {}
        });
      else if (single && view) open(view);
      box.current?.focus();
    } catch (e) {
      fail(e.message);
      mark(null);
      reload();
    } finally {
      if (alive.current) {
        lock(false);
        posts.sync();
      }
    }
  }
  async function stop() {
    try {
      await call("stop", { turn: active });
      posts.sync();
      reload();
    } catch (e) {
      fail(e.message);
    }
  }
  function keydown(e) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (selected && ["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(e.key) && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") move(-1);
      else if (e.key === "ArrowDown" || e.key === "ArrowUp")
        choose2((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + choices.length) % choices.length);
      else tag(selected);
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      send();
    }
  }
  const actions = (0, import_react21.useRef)(null);
  (0, import_react21.useLayoutEffect)(() => {
    actions.current = {
      decide: (id2, allow) => call("pluginDecision", { id: id2, allow }).then(() => posts.sync()).catch((e) => fail(e.message)),
      job: (jobId) => open(taskPanel, { view: "history", jobId }),
      sources: (row) => open(taskPanel, { view: "new", kind: "reader", goal: row.query }),
      tag,
      task,
      canvas: (row) => {
        if (!busy && !active && !pending) setApproval(row);
      },
      newVersion: (row) => {
        if (busy || active || pending) return;
        if (text.trim() || quote) return fail("\u8BF7\u5148\u5904\u7406\u8F93\u5165\u6846\u4E2D\u7684\u8349\u7A3F\u6216\u5F15\u7528");
        const writer = members.find((b) => b.enabled && b.id === row.newVersion);
        if (!writer) return fail("\u6210\u5458\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
        const recent = list.filter((m) => m.stage === "user" && !m.quote && m.name === "\u6211").slice(-6);
        const count = recent.map((m) => m.text.match(/(?<!\d)([1-9]\d?|100)\s*条/u)?.[1]).reverse().find(Boolean);
        const story = list.some(
          (m) => m.turn === row.turn && /短剧|剧本|分镜|视频提示词/.test(m.text)
        );
        const goal = story ? (count ? count + "\u6761" : "") + "\u77ED\u5267\u5267\u672C\u3001\u5206\u955C\u548C\u89C6\u9891\u63D0\u793A\u8BCD" : "\u65B0\u7248\u6587\u7A3F";
        mode(false);
        fill("@" + writer.name + " \u4FDD\u7559\u65E7\u7248\uFF0C\u6309\u4E4B\u524D\u7684\u8981\u6C42\u91CD\u65B0\u521B\u4F5C" + goal + "\uFF0C\u53E6\u5B58\u5230\u753B\u5E03\u3002");
      },
      retry,
      reply: (r) => {
        reply(r);
        box.current.focus();
      }
    };
  });
  const transcript = (0, import_react21.useMemo)(() => {
    if (!list) return null;
    const cards = new Map(group ? data.cards?.map((job) => [job.id, job]) : []);
    const discussions = /* @__PURE__ */ new Map();
    for (const row of list) {
      if (row.jobId && cards.has(row.jobId)) discussions.set(row.turn, []);
    }
    return list.map((row) => {
      const card = row.jobId && cards.get(row.jobId);
      const discussion = discussions.get(row.turn);
      if (card)
        return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(import_react21.default.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(TurnTask, { job: card, open, api: api2, sessionId: session, reload }),
          !!discussion.length && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("details", { className: "wt-discussion", children: [
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("summary", { children: "\u56E2\u961F\u7814\u8BA8" }),
            discussion
          ] })
        ] }, row.seq);
      const post = /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
        Post,
        {
          row,
          call,
          refresh: posts.sync,
          latest: !active && row.turn === list.at(-1).turn,
          quote: positions.get(row.quote),
          bot: data.roster.find((b) => b.id === row.bot),
          canRetry: ["error", "cancelled", "interrupted"].includes(row.status) && !active,
          actions,
          group
        },
        row.seq
      );
      if (discussion && stages[row.stage] && row.status === "done" && !row.approval && !row.error && !row.blockedOriginal && !row.newVersion && !row.canvasReceipt && !row.memory && !row.protected) {
        discussion.push(post);
        return null;
      }
      return post;
    });
  }, [list, positions, data.roster, data.cards, group, active, api2, session, open, reload]);
  const intent = group && !quote && groupIntent(text, plan, delegatedText);
  async function answer(choice, extra = {}) {
    if (busy || active) return;
    fail("");
    lock(true);
    try {
      await call("answer", {
        questionId: choice.questionId,
        confirmed: true,
        invite: choice.invite,
        ...choice.kind === "clarify" && { text },
        ...extra
      });
      if (!alive.current) return;
      if (choice.kind === "clarify" && !extra.cancel && !extra.recheck) input("");
      posts.bottom();
      window.dispatchEvent(new CustomEvent("wtt-space-refresh", { detail: session }));
      box.current?.focus();
    } catch (e) {
      if (alive.current) fail(e.message);
    } finally {
      if (alive.current) {
        lock(false);
        posts.sync();
        reload();
      }
    }
  }
  const hint = selected ? "\u2191 \u2193 \u9009\u62E9 \xB7 Enter \u70B9\u540D" : plan.error || (intent ? plan.together ? "\u5148\u7814\u8BA8\uFF0C\u518D\u5B89\u6392\u4EFB\u52A1" : (owner?.name || "\u7FA4\u4E3B") + "\u7EDF\u7B79\u4EA4\u4ED8" : plan.together ? owner?.name + "\u4E3B\u6301 \xB7 " + plan.calls + " \u6B21\u6A21\u578B\u8C03\u7528" : plan.calls > 1 ? plan.calls + " \u4F4D\u6210\u5458\u5206\u522B\u56DE\u590D" : group || plan.invited ? (plan.selected[0]?.name || "\u7FA4\u4E3B") + "\u56DE\u590D" : owner?.model || data.model || "DSH \u9ED8\u8BA4\u6A21\u578B");
  const canSend = !!list && !busy && !pending && !!text.trim() && !plan.error && text.length <= 6e3;
  const sample = group ? members.some((b) => b.kind === "lesson") ? "\u7EC4\u7EC7\u5927\u5BB6\u8BBE\u8BA1\u4E00\u95E8 AI \u4F01\u4E1A\u57F9\u8BAD\u8BFE\u7A0B" : "\u8BF7\u5927\u5BB6\u5206\u522B\u4ECB\u7ECD\u81EA\u5DF1\u80FD\u5E2E\u6211\u5B8C\u6210\u4EC0\u4E48" : prompts[owner?.kind];
  const shortcut = group ? "\u56E2\u961F\u7814\u8BA8" : taskLabel(owner);
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("section", { className: "wt-chat", "aria-label": name2 + (group ? "\u7FA4\u804A" : "\u79C1\u804A"), children: [
    approval && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      CanvasApproval,
      {
        row: approval,
        call,
        close: () => {
          setApproval(null);
          posts.sync();
          reload();
        }
      },
      session + approval.seq
    ),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("header", { className: "wt-top", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-row", children: [
        trigger,
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Face, { bot: group ? null : owner, size: 30 }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("h2", { title: name2, children: name2 }),
        group && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("small", { children: [
          members.length,
          " \u4F4D\u6210\u5458"
        ] }),
        !mobile && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(MemoryCard, { call, group, refresh: posts.sync }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
          import_dsh_client_ui_primitives14.Button,
          {
            className: "wt-setting",
            size: "sm",
            title: mobile ? "\u7B2C\u4E09\u65B9\u8FDE\u63A5" : group ? "\u7FA4\u8BBE\u7F6E" : "\u673A\u5668\u4EBA\u8BBE\u7F6E",
            "aria-label": mobile ? "\u7B2C\u4E09\u65B9\u8FDE\u63A5" : group ? "\u7FA4\u8BBE\u7F6E" : "\u673A\u5668\u4EBA\u8BBE\u7F6E",
            onClick: () => mobile ? channels() : group ? edit() : manage(owner?.id),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.IconSettingsOutlineRegular, { size: 16 }),
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("span", { children: mobile ? "\u7B2C\u4E09\u65B9\u8FDE\u63A5" : group ? "\u7FA4\u8BBE\u7F6E" : "\u673A\u5668\u4EBA\u8BBE\u7F6E" })
            ]
          }
        )
      ] }),
      group && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "wt-members", role: "group", "aria-label": "\u7FA4\u6210\u5458", children: members.map((bot) => /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
        import_dsh_client_ui_primitives14.Button,
        {
          size: "sm",
          disabled: !bot.enabled,
          title: "@" + bot.name,
          onClick: () => tag(bot),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Face, { bot, size: 20 }),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("span", { children: bot.name }),
            bot.id === room.owner && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: "\u7FA4\u4E3B" }),
            !bot.enabled && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: "\u5DF2\u505C\u7528" })
          ]
        },
        bot.id
      )) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      "div",
      {
        className: "wt-flow",
        "data-away": posts.away,
        ref: posts.scroll,
        onScroll: posts.readPosition,
        onWheel: (e) => {
          if (!e.ctrlKey && e.deltaY < 0 && e.currentTarget.scrollTop <= 1) posts.older();
        },
        onKeyDown: (e) => {
          if (["PageUp", "ArrowUp"].includes(e.key) && e.currentTarget.scrollTop <= 1) posts.older();
        },
        tabIndex: 0,
        role: "region",
        "aria-label": "\u804A\u5929\u8BB0\u5F55",
        children: /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-width", children: [
          !list && !posts.error && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { role: "status", children: "\u6B63\u5728\u6253\u5F00\u5BF9\u8BDD\u2026" }),
          list && !list.length && !pending && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Face, { bot: group ? null : owner, size: 48 }),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("h3", { children: name2 }),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { children: group ? "\u7FA4\u4E3B" + owner?.name + "\u8D1F\u8D23\u5206\u5DE5\u548C\u4EA4\u4ED8\u3002\u8F93\u5165 @ \u6307\u5B9A\u6210\u5458\u3002" : owner?.mission }),
            sample && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
              "button",
              {
                type: "button",
                className: "wt-example",
                disabled: !!text.trim(),
                onClick: () => fill(sample),
                children: [
                  sample,
                  /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Glyph, { name: "next" })
                ]
              }
            )
          ] }),
          transcript,
          pending && !list?.some((r) => r.turn === pending.turn) && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "wt-bubble wt-sending", children: pending.text })
        ] })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-foot", children: [
      posts.away && !selected && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(import_dsh_client_ui_primitives14.Button, { className: "wt-bottom", size: "sm", variant: "outline", onClick: posts.bottom, children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.IconChevronDownOutlineRegular, { size: 16 }),
        "\u56DE\u5230\u6700\u65B0"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-width", children: [
        !!posts.questions.length && !active && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "wt-inbox", children: posts.questions.map((choice) => /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
          "div",
          {
            className: "wt-decision",
            role: "group",
            "aria-label": "\u786E\u8BA4\u672C\u6B21\u5206\u5DE5",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("b", { children: choice.recheck ? "\u4E0A\u6B21\u4EFB\u52A1\u53CD\u9988" : choice.drafts ? "\u9009\u62E9\u8981\u91CD\u505A\u7684\u539F\u7A3F" : choice.names ? "\u9080\u8BF7\u7FA4\u5916\u6210\u5458\u53C2\u4E0E\u672C\u8F6E\uFF1F" : choice.empty ? "\u8FD9\u4E2A\u9879\u76EE\u8FD8\u6CA1\u6709\u753B\u5E03" : choice.boards ? "\u9009\u62E9\u753B\u5E03\u540E\u7EE7\u7EED" : choice.kind === "hold" ? "\u5F85\u4F60\u786E\u8BA4" : "\u8865\u5145\u540E\u7EE7\u7EED" }),
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: choice.label }),
              choice.names && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: "\u4EC5\u5171\u4EAB\u672C\u8F6E\u4EFB\u52A1\u548C\u6240\u9700\u8D44\u6599\uFF0C\u4E0D\u52A0\u5165\u7FA4\u804A\u3002" }),
              choice.recheck ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
                import_dsh_client_ui_primitives14.Button,
                {
                  size: "sm",
                  disabled: busy,
                  onClick: () => answer(choice, { recheck: true }),
                  children: choice.recheck === true ? "\u6838\u67E5\u4E0A\u6B21\u4EFB\u52A1" : "\u6838\u67E5\u5E76\u4FEE\u8BA2" + choice.recheck
                }
              ) : choice.drafts ? choice.drafts.map((d) => /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
                import_dsh_client_ui_primitives14.Button,
                {
                  size: "sm",
                  disabled: busy,
                  onClick: () => answer(choice, { draftSeq: d.seq }),
                  children: d.title
                },
                d.seq
              )) : choice.boards ? choice.boards.map((b, i) => /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
                import_dsh_client_ui_primitives14.Button,
                {
                  size: "sm",
                  disabled: busy,
                  onClick: () => answer(choice, { canvasId: b.id }),
                  children: [
                    choice.names ? "\u9080\u8BF7" + choice.names.join("\u3001") + " \xB7 " : "",
                    b.title || "\u753B\u5E03 " + (i + 1)
                  ]
                },
                b.id
              )) : choice.empty ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(import_jsx_runtime20.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: () => open("wtt-creation-workbench"), children: "\u6253\u5F00\u5DE5\u4F5C\u53F0" }),
                /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", disabled: busy, onClick: () => answer(choice), children: "\u5DF2\u65B0\u5EFA\uFF0C\u7EE7\u7EED" })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
                import_dsh_client_ui_primitives14.Button,
                {
                  size: "sm",
                  disabled: busy || choice.kind === "clarify" && !text.trim(),
                  onClick: () => answer(choice),
                  children: choice.names ? "\u9080\u8BF7" + choice.names.join("\u3001") : choice.kind === "hold" ? "\u786E\u8BA4\u7EE7\u7EED" : "\u7528\u8F93\u5165\u6846\u5185\u5BB9\u8865\u5145"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
                import_dsh_client_ui_primitives14.Button,
                {
                  size: "sm",
                  disabled: busy,
                  onClick: () => answer(choice, { cancel: true }),
                  children: "\u53D6\u6D88"
                }
              )
            ]
          },
          choice.questionId
        )) }),
        posts.error && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { role: "alert", children: [
          posts.error,
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: posts.sync, children: "\u91CD\u8FDE" })
        ] }),
        error && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { role: "alert", children: [
          error,
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", onClick: () => fail(""), children: "\u5173\u95ED" })
        ] }),
        selected && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { role: "listbox", id: menu, "aria-label": "\u70B9\u540D\u6210\u5458", className: "wt-menu", children: choices.map((bot) => /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
          "button",
          {
            type: "button",
            id: menu + bot.id,
            role: "option",
            "aria-selected": selected === bot,
            tabIndex: -1,
            onMouseDown: (e) => e.preventDefault(),
            onClick: () => tag(bot),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Face, { bot, size: 24 }),
              bot.name,
              group && room.owner === bot.id && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: "\u7FA4\u4E3B" }),
              group && !room.members.includes(bot.id) && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { children: "\u7FA4\u5916 \xB7 \u9700\u9080\u8BF7" })
            ]
          },
          bot.id
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-box", children: [
          quote && /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-reply", children: [
            /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("span", { children: [
              quote.name,
              " \xB7 ",
              summary(quote.text)
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { size: "sm", "aria-label": "\u53D6\u6D88\u5F15\u7528", onClick: () => reply(null), children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.IconCloseOutlineRegular, { size: 14 }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
            "textarea",
            {
              ref: box,
              rows: 2,
              "aria-label": "\u53D1\u7ED9" + name2,
              value: text,
              readOnly: busy,
              maxLength: 6e3,
              "aria-autocomplete": !mobile ? "list" : void 0,
              "aria-controls": selected ? menu : void 0,
              "aria-activedescendant": selected ? menu + selected.id : void 0,
              placeholder: mobile ? "\u548C" + name2 + "\u804A\u804A\u2026" : "\u53D1\u6D88\u606F\uFF0C\u8F93\u5165 @ \u70B9\u540D\u6210\u5458\u2026",
              onChange: (e) => {
                input(e.target.value);
                move(e.target.selectionStart);
                choose2(0);
                fail("");
              },
              onClick: (e) => move(e.target.selectionStart),
              onBlur: () => move(-1),
              onKeyDown: keydown
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "wt-sendrow", children: [
            !mobile && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
              import_dsh_client_ui_primitives14.Button,
              {
                size: "sm",
                "aria-label": "\u70B9\u540D\u6210\u5458",
                title: "\u70B9\u540D\u6210\u5458",
                onMouseDown: (e) => e.preventDefault(),
                onClick: () => tag(),
                children: "@ \u6210\u5458"
              }
            ),
            group ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
              import_dsh_client_ui_primitives14.Button,
              {
                size: "sm",
                "aria-pressed": !!(plan.together ?? together),
                title: "\u672C\u8F6E\u5148\u5206\u5DE5\u3001\u7814\u8BA8\u548C\u6C47\u603B\u3002\u6709\u660E\u786E\u4EA4\u4ED8\u8981\u6C42\u624D\u6267\u884C\uFF0C\u5E73\u65F6\u53EF\u76F4\u63A5\u6D3E\u5355",
                className: "wt-round",
                onClick: () => mode(!(plan.together ?? together)),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.IconUsersOutlineRegular, { size: 16 }),
                  shortcut
                ]
              }
            ) : /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
              import_dsh_client_ui_primitives14.Button,
              {
                size: "sm",
                disabled: !owner?.enabled,
                onClick: () => shortcut ? prepare(owner, text) : manage(owner?.id),
                children: shortcut || "\u914D\u7F6E\u80FD\u529B"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("small", { className: plan.error && !selected ? "wt-warn" : "", title: hint, children: [
              text.length > 5600 ? text.length + " / 6000 \xB7 " : "",
              hint
            ] }),
            active ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.Button, { "aria-label": "\u505C\u6B62\u56DE\u590D", title: "\u505C\u6B62\u56DE\u590D", className: "wt-send", onClick: stop, children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.IconStopFillRegular, { size: 17 }) }) : /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
              import_dsh_client_ui_primitives14.Button,
              {
                variant: "primary",
                "aria-label": "\u53D1\u9001",
                title: "\u53D1\u9001 \xB7 Enter\uFF0CShift + Enter \u6362\u884C",
                disabled: !canSend,
                className: "wt-send",
                onClick: () => send(),
                children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives14.IconSendOutlineRegular, { size: 18 })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
          Tools,
          {
            sessionId: session,
            team: true,
            groupOwner: group ? owner?.name || "\u7FA4\u4E3B" : void 0,
            renderFactorySlot,
            spaceRequest,
            clearSpace: () => requestSpace(null),
            currentBot: group || mobile ? null : owner?.id
          }
        )
      ] })
    ] })
  ] });
}
var Invitations = import_react21.default.createContext(null);
function TurnAnswers({ turn: { turn } }) {
  const scope = import_react21.default.useContext(Invitations);
  const job = scope?.data.cards?.find((j) => j.turn === turn);
  const event = scope?.data.memoryTurns?.[turn];
  if (event)
    return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(import_jsx_runtime20.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(MemoryCard, { call: scope.call, event, refresh: scope.reload }, event.source),
      job ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(TurnTask, { ...scope, job }, job.id) : scope.data.invites?.includes(turn) ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Answers, { turn, ...scope }) : null
    ] });
  if (job) return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(TurnTask, { ...scope, job }, job.id);
  if (!scope?.data.invites?.includes(turn)) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Answers, { turn, ...scope }, scope.sessionId + ":" + turn);
}
function Answers({ turn, call, data, open }) {
  const [rows, set] = (0, import_react21.useState)([]);
  const [error, fail] = (0, import_react21.useState)("");
  (0, import_react21.useEffect)(() => {
    const request = new AbortController();
    let timer;
    async function read() {
      try {
        const items = await call("answers", { turn }, request.signal);
        if (request.signal.aborted) return;
        set(items);
        fail(items.length ? "" : "\u672C\u8F6E\u5DF2\u4E2D\u65AD\uFF0C\u8BF7\u91CD\u65B0\u63D0\u95EE");
        if (items.some((row) => row.protected && row.status === "done"))
          timer = setTimeout(read, 1e4);
      } catch (e) {
        if (!request.signal.aborted) {
          set([]);
          fail(e.message);
        }
      }
    }
    read();
    return () => {
      request.abort();
      clearTimeout(timer);
    };
  }, [call, turn]);
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("section", { "aria-label": "\u673A\u5668\u4EBA\u56DE\u590D", className: "wt-answers", children: [
    error && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { role: "alert", children: error }),
    rows.map((row, index) => /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      Post,
      {
        openJob: open && ((jobId) => open(taskPanel, { view: "history", jobId })),
        row,
        bot: data.roster.find((b) => b.id === row.bot)
      },
      index
    ))
  ] });
}

// src/team-view.jsx
var import_react23 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives16 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/conversations.jsx
var import_react22 = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");
var import_dsh_client_ui_primitives15 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime21 = require("react/jsx-runtime");
function useSnapshot(store) {
  return (0, import_react22.useSyncExternalStore)(
    (0, import_react22.useCallback)((fn) => store.subscribe(fn), [store]),
    () => store.getSnapshot()
  );
}
function Conversations({
  ctx,
  ids,
  sessionId,
  workspace,
  api: api2,
  activate,
  dismiss,
  term,
  disabled
}) {
  const spaces = useSnapshot(ctx.workspaces.list);
  const sessions = useSnapshot(ctx.sessions.list);
  const all = (0, import_react22.useMemo)(
    () => conversations(ids, workspace, spaces, sessions),
    [ids, workspace, spaces, sessions]
  );
  const [archive, toggle2] = (0, import_react22.useState)(false);
  const [menu, more] = (0, import_react22.useState)(null);
  const [dialog, prompt] = (0, import_react22.useState)(null);
  const [title, edit] = (0, import_react22.useState)("");
  const [busy, lock] = (0, import_react22.useState)(false);
  const [error, fail] = (0, import_react22.useState)("");
  const [limit2, show] = (0, import_react22.useState)(30);
  const query = term.trim().toLowerCase();
  const [hits, setHits] = (0, import_react22.useState)(null);
  (0, import_react22.useEffect)(() => {
    if (!query || !ctx.sessions.search) {
      setHits(null);
      return;
    }
    const request = new AbortController();
    const timer = setTimeout(async () => {
      let result;
      try {
        result = await ctx.sessions.search(query, request.signal);
      } catch {
      }
      if (!request.signal.aborted)
        setHits({
          query,
          unavailable: !result?.ok,
          ids: new Set(result?.ok ? result.value.items.map((item) => item.sessionId) : [])
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [ctx, query]);
  const rows = all.filter(
    (row) => row.archived === archive && (row.title.toLowerCase().includes(query) || row.id.includes(query) || hits?.query === query && hits.ids.has(row.id))
  );
  const locked2 = busy || disabled;
  async function perform(action2, row) {
    if (locked2) return;
    more(null);
    fail("");
    const id2 = row.id;
    if (action2 === "rename" || action2 === "remove") {
      edit(row.title);
      prompt({ action: action2, row });
      return;
    }
    lock(true);
    try {
      const live = conversations(
        [id2],
        workspace,
        ctx.workspaces.list.getSnapshot(),
        ctx.sessions.list.getSnapshot()
      )[0];
      if (!live || live.archived !== row.archived) throw Error("\u4F1A\u8BDD\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
      if (action2 === "restore") {
        await ctx.uiWorkspace.unarchiveSession(id2);
        toggle2(false);
        return;
      }
      if (action2 === "visit") {
        if (id2 !== sessionId) {
          const target = await api2("owns", { sessionId: id2 });
          if (!target.owned || target.workspace !== workspace) throw Error("\u4F1A\u8BDD\u5DF2\u79FB\u51FA\u5F53\u524D\u5DE5\u4F5C\u533A");
          await activate({ sessionId: id2, workspace, directory: target.directory });
        }
        dismiss();
      } else if (action2 === "save") {
        if (!title.trim()) throw Error("\u8BF7\u8F93\u5165\u5BF9\u8BDD\u6807\u9898");
        const result = await ctx.sessions.using(
          id2,
          { source: "workspaceOperation" },
          (ref) => ref.binding.session.rename(title.trim())
        );
        if (!result.ok) throw Error(result.error.message);
        prompt(null);
      } else if (action2 === "archive") {
        if (live.running) throw Error("\u8BF7\u7B49\u672C\u8F6E\u56DE\u590D\u5B8C\u6210\u540E\u518D\u79FB\u9664");
        await ctx.uiWorkspace.archiveSession(id2);
        prompt(null);
        if (id2 === sessionId) await activate(await api2("open", { workspace }));
      } else if (action2 === "pin") await ctx.uiWorkspace.pinSession(id2);
      else if (action2 === "unpin") await ctx.uiWorkspace.unpinSession(id2);
    } catch (e) {
      fail(e.message || "\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5");
    } finally {
      lock(false);
    }
  }
  const rename = dialog?.action === "rename";
  const submit = () => perform(rename ? "save" : "archive", dialog.row);
  const cancel = () => {
    if (!busy) {
      prompt(null);
      fail("");
    }
  };
  const today = /* @__PURE__ */ new Date();
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "wt-history", "aria-label": "\u5386\u53F2\u5BF9\u8BDD", children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "wt-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h3", { children: archive ? "\u5DF2\u5F52\u6863" : "\u5C0F\u74E6\u7684\u5BF9\u8BDD" }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
        import_dsh_client_ui_primitives15.Button,
        {
          size: "sm",
          variant: "ghost",
          onClick: () => {
            toggle2(!archive);
            show(30);
            fail("");
          },
          children: archive ? "\u8FD4\u56DE\u5386\u53F2" : "\u5DF2\u5F52\u6863"
        }
      )
    ] }),
    error && !dialog && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { role: "alert", children: error }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "wt-past", children: [
      query && hits?.query === query && hits.unavailable && !rows.length && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { role: "status", children: "\u6682\u65F6\u53EA\u80FD\u6309\u6807\u9898\u548C\u7F16\u53F7\u67E5\u627E\u5BF9\u8BDD" }),
      !rows.length && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { role: "status", children: query ? ctx.sessions.search && hits?.query !== query ? "\u6B63\u5728\u641C\u7D22\u2026" : "\u6CA1\u6709\u5339\u914D\u7684\u5BF9\u8BDD" : archive ? "\u6682\u65E0\u5F52\u6863" : "\u6682\u65E0\u5386\u53F2\u5BF9\u8BDD" }),
      rows.slice(0, limit2).map((row, index) => {
        const { id: id2, title: title2, pin, running } = row;
        const section = dayLabel(row, today);
        const pinned = pin != null;
        return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_react22.default.Fragment, { children: [
          (!index || section !== dayLabel(rows[index - 1], today)) && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h4", { children: section }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "wt-past-row", "data-selected": id2 === sessionId, children: [
            archive ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { title: title2, children: title2 }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
              "button",
              {
                className: "wt-past-title",
                type: "button",
                disabled: locked2,
                "aria-current": id2 === sessionId ? "page" : void 0,
                title: title2 + " \xB7 " + new Date(row.time).toLocaleString("zh-CN"),
                onClick: () => perform("visit", row),
                children: title2
              }
            ),
            archive ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(import_dsh_client_ui_primitives15.Button, { size: "sm", disabled: locked2, onClick: () => perform("restore", row), children: "\u6062\u590D" }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
              import_dsh_client_ui_primitives15.Menu,
              {
                open: menu === id2,
                onClose: () => more(null),
                autoFocus: true,
                portal: true,
                anchor: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
                  import_dsh_client_ui_primitives15.Button,
                  {
                    size: "sm",
                    variant: "ghost",
                    "aria-label": "\u7BA1\u7406\u5BF9\u8BDD " + title2,
                    "aria-haspopup": "menu",
                    "aria-expanded": menu === id2,
                    disabled: locked2,
                    onClick: () => more(menu === id2 ? null : id2),
                    children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Glyph, { name: "dots", size: 18 })
                  }
                ),
                items: [
                  { id: pinned ? "unpin" : "pin", label: pinned ? "\u53D6\u6D88\u7F6E\u9876" : "\u7F6E\u9876" },
                  { id: "rename", label: "\u91CD\u547D\u540D" },
                  {
                    id: "remove",
                    label: running ? "\u56DE\u590D\u4E2D\uFF0C\u6682\u4E0D\u53EF\u79FB\u9664" : "\u4ECE\u5386\u53F2\u79FB\u9664",
                    disabled: running
                  }
                ],
                onSelect: (action2) => perform(action2, row)
              }
            )
          ] })
        ] }, id2);
      }),
      rows.length > limit2 && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(import_dsh_client_ui_primitives15.Button, { size: "sm", onClick: () => show(limit2 + 30), children: "\u663E\u793A\u66F4\u591A" })
    ] }),
    dialog && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(
      import_dsh_client_ui_primitives15.Modal,
      {
        open: true,
        title: rename ? "\u91CD\u547D\u540D\u5BF9\u8BDD" : "\u4ECE\u5386\u53F2\u79FB\u9664\uFF1F",
        className: "wt-modal",
        closeLabel: "\u5173\u95ED",
        onClose: cancel,
        footer: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(import_dsh_client_ui_primitives15.Button, { variant: "outline", disabled: busy, onClick: cancel, children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
            import_dsh_client_ui_primitives15.Button,
            {
              variant: "primary",
              disabled: busy || rename && !title.trim(),
              onClick: submit,
              children: rename ? "\u4FDD\u5B58" : "\u786E\u8BA4\u79FB\u9664"
            }
          )
        ] }),
        children: [
          rename ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
            import_dsh_client_ui_primitives15.Input,
            {
              "aria-label": "\u5BF9\u8BDD\u6807\u9898",
              "data-modal-autofocus": "",
              value: title,
              maxLength: 100,
              disabled: busy,
              onChange: (e) => edit(e.target.value),
              onKeyDown: (e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing && title.trim()) {
                  e.preventDefault();
                  submit();
                }
              }
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { children: [
            "\u300C",
            dialog.row.title,
            "\u300D\u5C06\u540C\u6B65\u79FB\u5230 DSH \u5F52\u6863\uFF0C\u53EF\u4ECE\u300C\u5DF2\u5F52\u6863\u300D\u6062\u590D\u3002"
          ] }),
          error && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { role: "alert", children: error })
        ]
      }
    )
  ] });
}
function EarlierMessages({ ctx, sessionId, workspace, ids, api: api2, activate }) {
  const spaces = useSnapshot(ctx.workspaces.list);
  const sessions = useSnapshot(ctx.sessions.list);
  const others = (0, import_react22.useMemo)(
    () => conversations(ids, workspace, spaces, sessions).filter((row) => !row.archived && row.id !== sessionId).sort((a, b) => b.time - a.time),
    [ids, workspace, spaces, sessions, sessionId]
  );
  const scope = JSON.stringify([workspace, sessionId, ...others.map((row) => row.id)]);
  return others.length ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Transcript, { ...{ api: api2, sessionId, workspace, others, activate } }, scope) : null;
}
function Transcript({ api: api2, sessionId, workspace, others, activate }) {
  const marker = (0, import_react22.useRef)(null);
  const [{ mount, view }, connectView] = (0, import_react22.useState)({});
  const position = (0, import_react22.useRef)(0);
  const request = (0, import_react22.useRef)(null);
  const anchor = (0, import_react22.useRef)(null);
  const [pages2, setPages] = (0, import_react22.useState)([]);
  const [error, fail] = (0, import_react22.useState)("");
  const [busy, lock] = (0, import_react22.useState)(false);
  const first = pages2[0];
  const index = first ? first.index + (first.next == null ? 1 : 0) : 0;
  const before = first?.next ?? void 0;
  const target = others[index];
  const load = (0, import_react22.useCallback)(
    async (distance = 0) => {
      if (!target || request.current) return;
      const abort = request.current = new AbortController();
      lock(true);
      fail("");
      try {
        const result = await api2("earlier", { sessionId, target: target.id, before }, abort.signal);
        if (abort.signal.aborted || !mount?.isConnected) return;
        anchor.current = { height: mount.offsetHeight, top: view.scrollTop, distance };
        setPages((old) => [{ index, ...result }, ...old]);
      } catch (e) {
        if (!abort.signal.aborted) fail(e.message || "\u8BFB\u53D6\u5931\u8D25");
      } finally {
        if (request.current === abort) {
          request.current = null;
          lock(false);
        }
      }
    },
    [target, api2, sessionId, before, index, mount, view]
  );
  (0, import_react22.useLayoutEffect)(() => {
    const main = marker.current.parentElement;
    let slot2;
    function connect() {
      if (slot2 && main.contains(slot2) && slot2.nextElementSibling?.matches("[data-chat-flow]"))
        return;
      slot2?.remove();
      const flow = main.querySelector("[data-chat-flow]");
      if (!flow) return;
      let scroll = flow.parentElement;
      while (scroll && scroll !== main && !/^(auto|scroll)$/.test(getComputedStyle(scroll).overflowY))
        scroll = scroll.parentElement;
      if (!scroll || scroll === main) return;
      slot2 = document.createElement("div");
      flow.before(slot2);
      position.current = scroll.scrollTop;
      connectView({ mount: slot2, view: scroll });
    }
    connect();
    const observer = new MutationObserver(connect);
    observer.observe(main, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      request.current?.abort();
      slot2?.remove();
    };
  }, []);
  (0, import_react22.useLayoutEffect)(() => {
    const previous = anchor.current;
    if (!view) return;
    if (!previous) {
      position.current = view.scrollTop;
      return;
    }
    anchor.current = null;
    const added = mount.offsetHeight - previous.height;
    const reveal = previous.top <= 1 ? Math.min(added, previous.distance, view.clientHeight / 2) : 0;
    view.scrollTop = previous.top + added - reveal;
    position.current = view.scrollTop;
  }, [pages2, mount, view]);
  (0, import_react22.useEffect)(() => {
    if (!view) return;
    function move(delta) {
      const top = view.scrollTop;
      if (delta < 0 && top <= 48 && !busy && !error) {
        const history = mount.nextElementSibling?.querySelector("[data-chat-history]");
        if (history?.querySelector("button:enabled") || ["loading", "processing"].includes(history?.dataset.chatHistory))
          return;
        load(-delta);
      }
      if (delta > 0 && (first || request.current || error) && top + view.clientHeight >= view.scrollHeight - 1) {
        request.current?.abort();
        request.current = null;
        anchor.current = null;
        setPages([]);
        lock(false);
        fail("");
      }
    }
    function scroll() {
      const delta = view.scrollTop - position.current;
      position.current = view.scrollTop;
      move(delta);
    }
    function wheel(e) {
      if (!e.ctrlKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) move(e.deltaY);
    }
    function key(e) {
      if (e.target.closest("input,textarea,[contenteditable=true]")) return;
      if (e.key === "PageUp") move(-view.clientHeight);
      if (e.key === "ArrowUp") move(-40);
      if (e.key === "End" || e.key === "PageDown" || e.key === "ArrowDown") move(1);
    }
    view.addEventListener("scroll", scroll);
    view.addEventListener("wheel", wheel, { passive: true });
    view.addEventListener("keydown", key);
    return () => {
      view.removeEventListener("scroll", scroll);
      view.removeEventListener("wheel", wheel);
      view.removeEventListener("keydown", key);
    };
  }, [mount, view, first, load, busy, error]);
  async function visit(id2) {
    if (request.current) return;
    const abort = request.current = new AbortController();
    lock(true);
    fail("");
    try {
      const ref = await api2("owns", { sessionId: id2 }, abort.signal);
      if (abort.signal.aborted) return;
      if (!ref.owned || ref.workspace !== workspace) throw Error("\u8BE5\u5BF9\u8BDD\u5DF2\u88AB\u79FB\u9664");
      await activate({ sessionId: id2, workspace, directory: ref.directory });
    } catch (e) {
      if (!abort.signal.aborted) fail(e.message || "\u6253\u5F00\u5931\u8D25");
    } finally {
      if (request.current === abort) {
        request.current = null;
        lock(false);
      }
    }
  }
  const content = mount && (first || busy || error) && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "wt-earlier", "aria-label": "\u5C0F\u74E6\u5F80\u671F\u6D88\u606F", children: [
    busy && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { role: "status", children: "\u8BFB\u53D6\u4E2D\u2026" }),
    error && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { role: "alert", children: [
      error,
      target && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(import_dsh_client_ui_primitives15.Button, { size: "sm", variant: "ghost", onClick: () => load(160), children: "\u91CD\u8BD5" })
    ] }),
    first && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "wt-transcript", "aria-label": "\u5F80\u671F\u6D88\u606F\u6B63\u6587", children: pages2.map(({ index: index2, messages }, i) => {
      const row = others[index2];
      const end = pages2[i + 1]?.index !== index2;
      return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_react22.default.Fragment, { children: [
        (!i || pages2[i - 1].index !== index2) && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "wt-transcript-topic", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { title: row.title, children: row.title }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(import_dsh_client_ui_primitives15.Button, { size: "sm", disabled: busy, onClick: () => visit(row.id), children: "\u6253\u5F00\u539F\u5BF9\u8BDD" })
        ] }),
        messages.map((m) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "wt-transcript-line", "data-user": m.user, children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("small", { children: [
            m.user ? "\u6211" : "\u5C0F\u74E6",
            " \xB7 ",
            new Date(m.time).toLocaleString("zh-CN")
          ] }),
          m.user ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "wt-bubble", children: m.text }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
            import_dsh_client_ui_primitives15.MarkdownText,
            {
              labels: {
                code: { copyLabel: "\u590D\u5236\u4EE3\u7801", copiedLabel: "\u5DF2\u590D\u5236" },
                footnotes: "\u6CE8\u91CA"
              },
              streaming: false,
              omitHtml: true,
              text: m.text.replace(/!\[/g, "[")
            }
          )
        ] }, m.seq)),
        !messages.length && end && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { children: "\u6B64\u6BB5\u6CA1\u6709\u53EF\u663E\u793A\u7684\u6587\u5B57\uFF0C\u53EF\u6253\u5F00\u539F\u5BF9\u8BDD\u67E5\u770B\u3002" })
      ] }, row.id + ":" + (pages2.length - i));
    }) })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { hidden: true, ref: marker }),
    content && (0, import_react_dom.createPortal)(content, mount)
  ] });
}

// src/team-view.jsx
var import_jsx_runtime22 = require("react/jsx-runtime");
var import_react24 = require("react");
function GroupForm({ initial, roster, submit, remove, hasDraft, close }) {
  const [original] = (0, import_react23.useState)(initial);
  const [deleting, confirm] = (0, import_react23.useState)(false);
  const [title, name2] = (0, import_react23.useState)(initial?.title || "");
  const [members, set] = (0, import_react23.useState)(initial?.members || [chief.id]);
  const [owner, lead] = (0, import_react23.useState)(initial?.owner || chief.id);
  const [error, fail] = (0, import_react23.useState)("");
  const [busy, lock] = (0, import_react23.useState)(false);
  const bots = roster.filter((b) => b.enabled || members.includes(b.id));
  function pick(id2) {
    const next = members.includes(id2) ? members.filter((v) => v !== id2) : [...members, id2];
    if (!next.includes(owner)) lead(next[0] || "");
    set(next);
    fail("");
  }
  async function save() {
    if (busy) return;
    lock(true);
    try {
      if (deleting) await remove(original);
      else await submit(validateGroup({ title, members, owner }, roster), original?.revision);
    } catch (e) {
      fail(e.message);
      lock(false);
    }
  }
  function cancelDelete() {
    if (busy) return;
    fail("");
    confirm(false);
  }
  if (deleting)
    return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(
      import_dsh_client_ui_primitives16.Modal,
      {
        open: true,
        title: "\u5220\u9664\u7FA4\u804A",
        tone: "warning",
        closeLabel: "\u5173\u95ED",
        className: "wt-modal",
        onClose: cancelDelete,
        footer: /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            import_dsh_client_ui_primitives16.Button,
            {
              "data-modal-autofocus": "",
              variant: "outline",
              disabled: busy,
              onClick: cancelDelete,
              children: "\u53D6\u6D88"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives16.Button, { variant: "primary", disabled: busy, onClick: save, children: "\u786E\u8BA4\u5220\u9664" })
        ] }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { children: [
            "\u5C06\u300C",
            original.title,
            "\u300D\u79FB\u5165\u300C\u5DF2\u5220\u9664\u7FA4\u804A\u300D\uFF1F"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { children: "\u7FA4\u804A\u8BB0\u5F55\u548C\u7FA4\u8BB0\u5FC6\u53EF\u968F\u7FA4\u6062\u590D\u3002\u673A\u5668\u4EBA\u3001\u79C1\u804A\u548C\u9879\u76EE\u6210\u679C\u5747\u4FDD\u7559\u3002" }),
          error && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { role: "alert", children: error })
        ]
      },
      "delete"
    );
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
    import_dsh_client_ui_primitives16.Modal,
    {
      open: true,
      title: initial ? "\u7FA4\u8BBE\u7F6E" : "\u65B0\u5EFA\u7FA4\u804A",
      closeLabel: "\u5173\u95ED",
      className: "wt-modal",
      onClose: () => !busy && close(),
      footer: /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
        original && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
          import_dsh_client_ui_primitives16.Button,
          {
            className: "wt-delete-group",
            disabled: busy,
            onClick: () => {
              if (hasDraft) return fail("\u7FA4\u91CC\u6709\u672A\u53D1\u9001\u7684\u8349\u7A3F\uFF0C\u8BF7\u5148\u53D1\u9001\u6216\u6E05\u7A7A\u540E\u518D\u5220\u9664");
              fail("");
              confirm(true);
            },
            children: "\u5220\u9664\u7FA4\u804A"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives16.Button, { variant: "outline", disabled: busy, onClick: close, children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives16.Button, { variant: "primary", disabled: busy, onClick: save, children: initial ? "\u4FDD\u5B58\u66F4\u6539" : "\u521B\u5EFA\u7FA4\u804A" })
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-form", children: [
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("label", { children: [
          "\u7FA4\u540D",
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            import_dsh_client_ui_primitives16.Input,
            {
              "aria-label": "\u7FA4\u540D",
              "data-modal-autofocus": "",
              value: title,
              maxLength: 40,
              disabled: busy,
              placeholder: "\u4F8B\u5982\uFF0C\u8BFE\u7A0B\u7814\u53D1\u7EC4",
              onChange: (e) => name2(e.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("span", { children: [
            "\u6210\u5458 \xB7 ",
            members.length,
            " / ",
            limit
          ] }),
          !initial && ["lesson", "exam"].every((k) => bots.some((b) => b.id === k && b.enabled)) && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            import_dsh_client_ui_primitives16.Button,
            {
              size: "sm",
              disabled: busy,
              onClick: () => {
                name2(title || "\u8BFE\u7A0B\u7814\u53D1\u7EC4");
                set([chief.id, "lesson", "exam"]);
                lead(chief.id);
                fail("");
              },
              children: "\u9884\u9009\u8BFE\u7A0B\u7814\u53D1\u7EC4"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { className: "wt-picks", role: "group", "aria-label": "\u9009\u62E9\u7FA4\u6210\u5458", children: bots.map((b) => {
          const checked = members.includes(b.id);
          return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("label", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
              "input",
              {
                type: "checkbox",
                disabled: busy || !checked && (!b.enabled || members.length >= limit),
                checked,
                onChange: () => pick(b.id)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Face, { bot: b, size: 24 }),
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("span", { children: b.name }),
            !b.enabled && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: "\u5DF2\u505C\u7528" })
          ] }, b.id);
        }) }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("label", { children: [
          "\u7FA4\u4E3B",
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            "select",
            {
              "aria-label": "\u7FA4\u4E3B",
              value: owner,
              disabled: !members.length || busy,
              onChange: (e) => lead(e.target.value),
              children: members.map((id2) => bots.find((b) => b.id === id2)).filter(Boolean).map((b) => /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("option", { value: b.id, disabled: !b.enabled, children: b.name }, b.id))
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: "\u672A\u70B9\u540D\u65F6\u7531\u7FA4\u4E3B\u56DE\u590D\u3002\u6210\u5458\u80FD\u770B\u5230\u672C\u7FA4\u7684\u666E\u901A\u53D1\u8A00\u3002" }),
        error && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { role: "alert", children: error })
      ] })
    }
  );
}
function DeletedGroups({ groups, restore, close }) {
  const [busy, lock] = (0, import_react23.useState)(false);
  const [error, fail] = (0, import_react23.useState)("");
  const counts = /* @__PURE__ */ new Map();
  for (const group of groups) counts.set(group.title, (counts.get(group.title) || 0) + 1);
  const order = new Map(counts);
  const rows = groups.map((group) => {
    const index = order.get(group.title);
    order.set(group.title, index - 1);
    const label2 = counts.get(group.title) > 1 ? group.title + "\uFF08\u7B2C " + index + " \u4E2A\u521B\u5EFA\uFF09" : group.title;
    return { group, label: label2 };
  });
  async function recover(group) {
    if (busy) return;
    lock(true);
    fail("");
    try {
      await restore(group);
    } catch (e) {
      fail(e.message);
      lock(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(
    import_dsh_client_ui_primitives16.Modal,
    {
      open: true,
      title: "\u5DF2\u5220\u9664\u7FA4\u804A",
      closeLabel: "\u5173\u95ED",
      className: "wt-modal",
      onClose: () => !busy && close(),
      children: [
        error && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { role: "alert", children: error }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-form", children: [
          !groups.length && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: "\u6682\u65E0\u5DF2\u5220\u9664\u7FA4\u804A" }),
          rows.map(({ group, label: label2 }) => /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-row wt-restore-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("span", { children: label2 }),
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
              import_dsh_client_ui_primitives16.Button,
              {
                variant: "outline",
                size: "sm",
                "aria-label": "\u6062\u590D" + label2,
                disabled: busy,
                onClick: () => recover(group),
                children: "\u6062\u590D"
              }
            )
          ] }, group.session))
        ] })
      ]
    }
  );
}
function Directory({
  history,
  data,
  current,
  pick,
  close,
  manage,
  create,
  deleted,
  addBot,
  records,
  capabilities: capabilities2,
  learning,
  notify,
  disabled,
  read,
  channels
}) {
  const key = "wtt-bot.sections." + history.workspace;
  const [opened, setOpened] = (0, import_react23.useState)(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return {
        team: saved?.team !== false,
        groups: saved?.groups === true,
        direct: saved?.direct === true
      };
    } catch {
      return { team: true, groups: false, direct: false };
    }
  });
  const [term, search] = (0, import_react23.useState)(null);
  const searching = term !== null;
  const query = term?.trim().toLowerCase();
  const matches = (name2) => !query || name2.toLowerCase().includes(query);
  const mobiles = data.rooms.filter(
    (r) => r.type === "dm" && r.owner === chief.id && matches(r.title)
  );
  const groups = data.rooms.filter((r) => r.type === "group" && matches(r.title));
  const assistant = data.roster.find((b) => b.id === chief.id) ?? chief;
  const showChief = matches([chief.name, assistant.alias].join(" "));
  function unread(room) {
    return room?.last > 0 && room.session !== current?.session && room.last > (read.get(room.session) ?? room.last);
  }
  function section(id2, title, rooms, actions) {
    if (searching) return /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("h3", { className: "wt-match", children: title });
    const expanded = opened[id2];
    const notice = !expanded && (rooms.some(unread) ? "\u65B0\u6D88\u606F" : rooms.some((r) => r.running) ? "\u56DE\u590D\u4E2D" : "");
    return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(
        "button",
        {
          type: "button",
          className: "wt-toggle-team",
          "aria-expanded": expanded,
          onClick: () => {
            const next = { ...opened, [id2]: !expanded };
            setOpened(next);
            try {
              localStorage.setItem(key, JSON.stringify(next));
            } catch {
            }
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Glyph, { name: "down", size: 15 }),
            title,
            notice && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: notice })
          ]
        }
      ),
      actions
    ] });
  }
  function row(bot, room, label2, active = false) {
    return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(
      "button",
      {
        type: "button",
        "data-bot": bot?.id,
        "data-group": room?.type === "group" ? room.session : void 0,
        disabled: disabled || !bot?.enabled && bot && !room,
        className: "wt-person",
        "aria-current": active ? "page" : void 0,
        onClick: () => {
          search(null);
          pick(bot, room);
        },
        title: bot?.alias ? bot.alias + " \xB7 " + bot.name : bot?.name || room.title,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Face, { bot }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("span", { children: bot?.alias || bot?.name || room.title }),
          room?.running ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: "\u56DE\u590D\u4E2D" }) : unread(room) ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: "\u65B0\u6D88\u606F" }) : label2 && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: label2 })
        ]
      },
      bot?.id || room.session
    );
  }
  const visible = data.roster.slice(1).filter(
    (b) => (b.enabled || data.rooms.some((r) => r.type === "dm" && r.owner === b.id)) && matches([b.name, b.alias].join(" "))
  );
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-search", children: [
      /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
        import_dsh_client_ui_primitives16.Input,
        {
          "aria-label": "\u641C\u7D22\u5BF9\u8BDD\u548C\u56E2\u961F",
          type: "search",
          placeholder: "\u641C\u7D22\u5BF9\u8BDD\u548C\u56E2\u961F",
          value: term ?? "",
          onFocus: () => search((value) => value ?? ""),
          onChange: (e) => search(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Escape" && !e.nativeEvent.isComposing && searching) {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.blur();
              search(null);
            }
          }
        }
      ),
      !searching ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
        import_dsh_client_ui_primitives16.Button,
        {
          "data-modal-autofocus": "",
          size: "sm",
          variant: "ghost",
          "aria-label": "\u6536\u8D77\u56E2\u961F",
          title: "\u6536\u8D77\u56E2\u961F",
          onClick: close,
          children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives16.IconPanelLeftOutlineRegular, { size: 17 })
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
        import_dsh_client_ui_primitives16.Button,
        {
          size: "sm",
          variant: "ghost",
          "aria-label": "\u9000\u51FA\u641C\u7D22",
          title: "\u9000\u51FA\u641C\u7D22",
          onClick: () => search(null),
          children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives16.IconCloseOutlineRegular, { size: 15 })
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-directory", children: [
      (!searching || query && (showChief || mobiles.length > 0)) && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
        section("team", "\u6211\u7684\u56E2\u961F", mobiles),
        (searching || opened.team) && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
          showChief && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-chief-row", children: [
            row(assistant, null, assistant.alias ? "\u5C0F\u74E6" : "\u603B\u52A9\u624B", !current),
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
              import_dsh_client_ui_primitives16.Button,
              {
                size: "sm",
                variant: "ghost",
                "aria-label": "\u5C0F\u74E6\u8BBE\u7F6E",
                title: "\u5C0F\u74E6\u8BBE\u7F6E",
                disabled,
                onClick: () => manage(chief.id),
                children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives16.IconSettingsOutlineRegular, { size: 16 })
              }
            )
          ] }),
          mobiles.map(
            (mobile) => row(
              {
                ...chief,
                id: mobile.title === "\u5C0F\u74E6 \xB7 \u5FAE\u4FE1" ? "wx-chief" : "im-" + mobile.session,
                name: mobile.title
              },
              mobile,
              data.receiver === mobile.session || data.external?.includes(mobile.session) ? "\u63A5\u5F85\u4E2D" : "",
              current?.session === mobile.session
            )
          )
        ] })
      ] }),
      (!searching || query && groups.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
        section(
          "groups",
          "\u7FA4\u804A",
          groups,
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
            !!data.deletedGroups?.length && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
              import_dsh_client_ui_primitives16.Button,
              {
                size: "sm",
                variant: "ghost",
                "aria-label": "\u5DF2\u5220\u9664\u7FA4\u804A",
                title: "\u5DF2\u5220\u9664\u7FA4\u804A",
                disabled,
                onClick: deleted,
                children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Glyph, { name: "restore" })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
              import_dsh_client_ui_primitives16.Button,
              {
                size: "sm",
                variant: "ghost",
                "aria-label": "\u65B0\u5EFA\u7FA4\u804A",
                title: "\u65B0\u5EFA\u7FA4\u804A",
                disabled,
                onClick: create,
                children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Glyph, { name: "add", size: 17 })
              }
            )
          ] })
        ),
        (searching || opened.groups) && (groups.length ? groups.map(
          (r) => row(null, r, r.members.length + " \u4F4D", current?.session === r.session)
        ) : /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { children: "\u6682\u65E0\u7FA4\u804A" }))
      ] }),
      (!searching || query && visible.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
        section(
          "direct",
          "\u79C1\u804A",
          data.rooms.filter((r) => r.type === "dm" && r.owner !== chief.id),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            import_dsh_client_ui_primitives16.Button,
            {
              size: "sm",
              variant: "ghost",
              "aria-label": "\u65B0\u5EFA\u673A\u5668\u4EBA",
              title: "\u65B0\u5EFA\u673A\u5668\u4EBA",
              disabled,
              onClick: addBot,
              children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Glyph, { name: "add", size: 17 })
            }
          )
        ),
        (searching || opened.direct) && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
          visible.map((b) => {
            const room = data.rooms.find((r) => r.type === "dm" && r.owner === b.id);
            return row(
              b,
              room,
              !b.enabled ? "\u5DF2\u505C\u7528" : "",
              current?.type === "dm" && current.owner === b.id
            );
          }),
          !visible.length && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { children: "\u6682\u65E0\u53EF\u7528\u673A\u5668\u4EBA" })
        ] })
      ] }),
      searching && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
        Conversations,
        {
          ...history,
          dismiss: () => {
            search(null);
            history.dismiss();
          },
          disabled,
          term,
          ids: data.conversations
        }
      )
    ] }, searching ? "search" : "team"),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_dsh_client_ui_primitives16.Button, { size: "sm", variant: "ghost", className: "wt-records", onClick: records, children: [
      /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Glyph, { name: "history" }),
      "\u4EFB\u52A1\u8BB0\u5F55"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Management, { ...history, ...{ manage, channels, addBot, capabilities: capabilities2, learning, notify } })
  ] });
}
function Team({
  ctx,
  known,
  sessionId,
  workspace,
  api: api2,
  activate,
  onChange,
  children,
  navigate,
  drafts,
  Tools,
  renderFactorySlot,
  Channels,
  read,
  directory,
  memberMenus
}) {
  const [data, set] = (0, import_react23.useState)(() => directory.get(sessionId) || null);
  const [error, fail] = (0, import_react23.useState)("");
  const [modal, show] = (0, import_react23.useState)(null);
  const [plugins, setPlugins] = (0, import_react23.useState)(null);
  const [busy, lock] = (0, import_react23.useState)(false);
  const [fold, collapse] = (0, import_react23.useState)(() => {
    try {
      return localStorage.getItem("wtt-bot.fold") === "1";
    } catch {
      return false;
    }
  });
  const [narrow, compact] = (0, import_react23.useState)(false);
  const area = (0, import_react23.useRef)(null);
  const count = (0, import_react23.useRef)(0);
  const active = (0, import_react23.useRef)(false);
  const call = (0, import_react23.useCallback)(
    (action2, p, signal) => api2("team." + action2, { sessionId, ...p }, signal),
    [api2, sessionId]
  );
  const reload = (0, import_react23.useCallback)(async () => {
    const mine = ++count.current;
    try {
      const result = await call("list");
      if (active.current && mine === count.current) {
        set(result);
      }
    } catch (e) {
      if (active.current && mine === count.current) fail(e.message);
    }
  }, [call]);
  (0, import_react23.useEffect)(() => {
    for (const r of data?.rooms || [])
      if (r.session === sessionId || !read.has(r.session)) read.set(r.session, r.last || 0);
  }, [data, sessionId, read]);
  (0, import_react23.useEffect)(() => {
    active.current = true;
    rememberWorkspace(workspace, sessionId);
    if (!directory.delete(sessionId)) reload();
    const off = onChange(reload);
    window.addEventListener("focus", reload);
    return () => {
      active.current = false;
      off();
      window.removeEventListener("focus", reload);
    };
  }, [reload, onChange, directory, sessionId, workspace]);
  (0, import_react23.useLayoutEffect)(() => {
    const small = window.matchMedia("(max-width: 960px)");
    const measure = () => compact(small.matches || area.current.clientWidth < 770);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area.current);
    small.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      small.removeEventListener("change", measure);
    };
  }, []);
  const room = data?.rooms.find((r) => r.session === sessionId);
  (0, import_react23.useEffect)(() => {
    if (data && !room) rememberWorkspace(workspace, sessionId, true);
  }, [!!data, room, workspace, sessionId]);
  (0, import_react23.useEffect)(() => {
    if (room) return;
    const source = ctx.sessions.binding(sessionId)?.eventSource;
    return source?.subscribe(() => {
      const { change } = source.getSnapshot();
      if (change.kind === "append" && change.entries.some(({ event }) => event?.type === "turn/end"))
        reload();
    });
  }, [ctx, sessionId, !!room, reload]);
  (0, import_react23.useLayoutEffect)(() => {
    if (room || !data) return;
    memberMenus.set(sessionId, data.roster);
    return () => memberMenus.delete(sessionId);
  }, [memberMenus, sessionId, data, room]);
  const members = room ? membersFor(room, data.roster) : [];
  const owner = members.find((b) => b.id === room?.owner);
  const group = room?.type === "group";
  (0, import_react23.useEffect)(() => {
    if (!data?.rooms.some((r) => r.running && r.session !== sessionId)) return;
    const timer = setTimeout(reload, 1800);
    return () => clearTimeout(timer);
  }, [data, sessionId, reload]);
  (0, import_react23.useEffect)(() => {
    if (!data?.receiver && !data?.external?.length) return;
    const abort = new AbortController();
    let timer;
    async function poll() {
      if (!document.hidden) {
        try {
          const { last, session, others = [] } = await call("activity", {}, abort.signal);
          const item = data.rooms.find((r) => r.session === data.receiver);
          if (!abort.signal.aborted && (session !== data.receiver || item && (item.last !== last || item.running) || others.some(
            (other) => data.rooms.some(
              (r) => r.session === other.session && (r.last !== other.last || r.running)
            )
          ))) {
            await reload();
            if (session === sessionId && item?.last !== last)
              window.dispatchEvent(new CustomEvent("wtt-space-refresh", { detail: sessionId }));
          }
        } catch {
        }
      }
      if (!abort.signal.aborted) timer = setTimeout(poll, 2600);
    }
    timer = setTimeout(poll, 2600);
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [data, call, reload, sessionId]);
  function toggle2(value) {
    collapse(value);
    try {
      localStorage.setItem("wtt-bot.fold", value ? "1" : "0");
    } catch {
    }
  }
  function open(key, target) {
    try {
      navigate(sessionId, key, target);
      fail("");
    } catch (e) {
      fail(e.message);
    }
  }
  async function select(bot, target) {
    if (busy) return;
    show(null);
    if (target?.session === sessionId || bot?.id === chief.id && !room) return;
    fail("");
    lock(true);
    try {
      const result = bot?.id === chief.id ? await api2("open", { workspace, recent: recentConversation(workspace) }) : target ? { workspace, sessionId: target.session } : await call("direct", { botId: bot.id });
      if (active.current) await activate(result);
    } catch (e) {
      fail(e.message);
      reload();
    } finally {
      lock(false);
    }
  }
  const manage = (botId) => {
    show(null);
    open(taskPanel, { view: "manage", botId });
  };
  async function save(form, revision2) {
    const editing = modal === "edit";
    const result = await call(editing ? "edit" : "create", { group: form, revision: revision2 });
    if (!active.current) return;
    if (editing) {
      await reload();
      show(null);
    } else await activate(result);
  }
  async function remove(target) {
    await call("delete", { groupId: target.session, revision: target.revision, confirmed: true });
    known.delete(target.session);
    directory.delete(target.session);
    read.delete(target.session);
    show(null);
    try {
      await activate(await api2("open", { workspace, recent: recentConversation(workspace) }));
    } catch (e) {
      fail("\u7FA4\u804A\u5DF2\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00 WTT Bot\u3002" + e.message);
    }
  }
  async function restore(target) {
    const result = await call("restore", {
      groupId: target.session,
      revision: target.revision,
      confirmed: true
    });
    if (!active.current) return;
    show(null);
    try {
      await activate(result);
    } catch (e) {
      fail("\u5DF2\u6062\u590D\uFF0C\u8BF7\u5728\u7FA4\u804A\u5217\u8868\u6253\u5F00\u3002" + e.message);
      reload();
    }
  }
  (0, import_react23.useEffect)(() => {
    if (!data?.cards?.some((j) => j.busy)) return;
    const timer = setTimeout(reload, 900);
    return () => clearTimeout(timer);
  }, [data, reload]);
  const dir = data && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
    Directory,
    {
      history: { ctx, api: api2, sessionId, workspace, activate, dismiss: () => show(null) },
      ...{ data, read, current: room, pick: select, disabled: busy },
      close: () => modal ? show(null) : toggle2(true),
      create: () => show("create"),
      deleted: () => show("deleted"),
      addBot: () => {
        show(null);
        open(taskPanel, { view: "manage", create: {} });
      },
      notify: fail,
      records: () => {
        show(null);
        open(taskPanel, { view: "history" });
      },
      learning: () => {
        show(null);
        open(taskPanel, { view: "learning" });
      },
      capabilities: async (view) => {
        show(view);
        setPlugins(null);
        try {
          setPlugins(await api2("capabilities", { sessionId, team: view === "agents" }));
        } catch (e) {
          setPlugins({ error: e.message });
        }
      },
      channels: () => show("channels"),
      manage
    },
    workspace
  );
  const sidebar = !narrow && !fold && data;
  const trigger = /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(
    import_dsh_client_ui_primitives16.Button,
    {
      size: "sm",
      "aria-label": "\u5C55\u5F00\u56E2\u961F",
      title: "\u5C55\u5F00\u56E2\u961F",
      onClick: () => narrow ? show("directory") : toggle2(false),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives16.IconPanelLeftOutlineRegular, { size: 17 }),
        "\u56E2\u961F"
      ]
    }
  );
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { ref: area, className: "wt-layout", "data-channel": room?.type || "native", children: [
    sidebar && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("nav", { "aria-label": "\u56E2\u961F\u4F1A\u8BDD", className: "wt-sidebar", children: dir }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-main", children: [
      error && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { role: "alert", className: "wt-error", children: [
        error,
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
          import_dsh_client_ui_primitives16.Button,
          {
            size: "sm",
            onClick: () => {
              fail("");
              reload();
            },
            children: "\u91CD\u8BD5"
          }
        )
      ] }),
      !data ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("span", { role: "status", className: "wt-loading", children: "\u6B63\u5728\u6253\u5F00\u4F1A\u8BDD\u2026" }) : room ? /* @__PURE__ */ (0, import_react24.createElement)(
        Chat,
        {
          ...{
            room,
            data,
            owner,
            group,
            members,
            api: api2,
            call,
            open,
            reload,
            drafts,
            Tools,
            renderFactorySlot,
            manage,
            channels: () => show("channels"),
            trigger: sidebar ? null : trigger,
            edit: () => show("edit")
          },
          key: sessionId
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
        !sidebar && data && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { className: "wt-opener", children: trigger }),
        data.conversations?.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
          EarlierMessages,
          {
            ...{ ctx, sessionId, api: api2, workspace, activate },
            ids: data.conversations
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Invitations.Provider, { value: { sessionId, data, call, open, api: api2, reload }, children })
      ] })
    ] }),
    modal === "directory" && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
      import_dsh_client_ui_primitives16.Modal,
      {
        open: true,
        headless: true,
        title: "\u56E2\u961F\u4F1A\u8BDD",
        className: "wt-modal wt-drawer",
        onClose: () => show(null),
        children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("nav", { "aria-label": "\u56E2\u961F\u4F1A\u8BDD", className: "wt-sidebar", children: dir })
      }
    ),
    modal === "agents" && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives16.Modal, { open: true, title: "\u56E2\u961F\u80FD\u529B", className: "wt-modal wt-agent-map", onClose: () => show(null), children: !plugins ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { role: "status", children: "\u6B63\u5728\u8BFB\u53D6\u2026" }) : plugins.error ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { role: "alert", children: plugins.error }) : !plugins.agents?.length ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { children: "\u5F53\u524D\u5DE5\u4F5C\u533A\u6CA1\u6709\u542F\u7528\u7684\u6210\u5458" }) : /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("p", { children: [
        "\u672C\u5DE5\u4F5C\u533A \xB7 ",
        plugins.agents.length,
        " \u4F4D\u6210\u5458"
      ] }),
      plugins.agents.map((c) => /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("details", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("summary", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("strong", { children: c.name }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("small", { children: [
            c.recent?.busy ? "\u672C\u4F1A\u8BDD\u6267\u884C\u4E2D \xB7 " : "",
            c.outputs.join("\u3001") || "\u5BF9\u8BDD\u54A8\u8BE2"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { children: c.mission }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("dl", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("dt", { children: [
            "\u4F18\u5148\u6280\u80FD",
            c.inherits ? " \xB7 \u8DDF\u968F\u5C0F\u74E6" : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("dd", { children: c.skills.join("\u3001") || "\u6309\u4EFB\u52A1\u5339\u914D" }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("dt", { children: "\u89D2\u8272\u64CD\u4F5C" }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("dd", { children: c.operations.join("\u3001") || "\u6682\u65E0\u5339\u914D\u64CD\u4F5C" }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("dt", { children: "\u7ED1\u5B9A\u8D44\u6599\u5E93" }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("dd", { children: [
            c.sources,
            " \u4E2A"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("dt", { children: "\u672C\u4F1A\u8BDD\u8FD1\u671F\u4EFB\u52A1" }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("dd", { children: [
            "\u5B8C\u6210 ",
            c.recent.done,
            " \xB7 \u8FD4\u4FEE ",
            c.recent.reworked
          ] })
        ] })
      ] }, c.id)),
      /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: "\u901A\u7528\u64CD\u4F5C\u89C1\u300C\u63D2\u4EF6\u72B6\u6001\u300D\u3002\u5B9E\u9645\u6267\u884C\u65F6\u6838\u5BF9\u6388\u6743\u3002" })
    ] }) }),
    modal === "capabilities" && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_dsh_client_ui_primitives16.Modal, { open: true, title: "\u63D2\u4EF6\u72B6\u6001", className: "wt-modal", onClose: () => show(null), children: [
      panels.filter(([key]) => ctx.slots.entries("main").some((e) => e.options.key === key)).map(([key, , title]) => /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-extension", children: [
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("span", { children: [
          title,
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: plugins?.plugins?.find((p) => p.id === key)?.actions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("summary", { children: [
              plugins.plugins.find((p) => p.id === key).actions.length,
              " \u9879\u64CD\u4F5C"
            ] }),
            plugins.plugins.find((p) => p.id === key).actions.map((a) => a.label).join(" \xB7 ")
          ] }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
          import_dsh_client_ui_primitives16.Button,
          {
            size: "sm",
            variant: "ghost",
            "data-view": key,
            onClick: () => {
              show(null);
              open(key);
            },
            children: "\u53F3\u4FA7\u6253\u5F00"
          }
        )
      ] }, key)),
      !plugins ? "\u6B63\u5728\u8BFB\u53D6\u5BBF\u4E3B\u6CE8\u518C\u4FE1\u606F\u2026" : plugins.error ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { role: "alert", children: plugins.error }) : !plugins.available ? "\u5BBF\u4E3B\u672A\u63D0\u4F9B\u63D2\u4EF6\u76EE\u5F55" : /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
        (plugins.tools?.length > 0 || plugins.skills?.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("details", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("summary", { children: [
            "\u672C\u8F6E\u53EF\u7528\u5DE5\u5177 ",
            plugins.tools.length,
            " \xB7 \u6280\u80FD ",
            plugins.skills.length
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { children: plugins.tools.join("\u3001") }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { children: plugins.skills.join("\u3001") })
        ] }),
        plugins.entries.filter((item) => !item.name.startsWith("@wtt/")).map((item, i) => /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wt-extension", children: [
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("span", { children: [
            item.name,
            " ",
            item.version,
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: plugins.extensions?.filter((op) => op.name === item.name).map(
              (op) => op.method + " \xB7 " + { read: "\u53EA\u8BFB", write: "\u539F\u63D2\u4EF6\u786E\u8BA4", task: "\u53EF\u67E5\u8FDB\u5EA6" }[op.mode]
            ).join(" / ") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("small", { children: item.status })
        ] }, i))
      ] })
    ] }),
    modal === "channels" && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Channels, { sessionId, close: () => show(null) }),
    modal === "deleted" && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
      DeletedGroups,
      {
        groups: data.deletedGroups || [],
        restore,
        close: () => show(null)
      }
    ),
    (modal === "edit" || modal === "create") && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
      GroupForm,
      {
        initial: modal === "edit" ? room : null,
        roster: data.roster,
        submit: save,
        remove,
        hasDraft: !!(drafts.get(sessionId)?.text || drafts.get(sessionId)?.quote),
        close: () => show(null)
      }
    )
  ] });
}
function TeamFrame(props) {
  const ref = (0, import_react23.useRef)(null);
  const [scope, set] = (0, import_react23.useState)();
  const { known, verify, children } = props;
  (0, import_react23.useLayoutEffect)(() => {
    const element = ref.current.closest("[data-conversation-content]");
    if (!element || element.dataset.conversationVariant !== "main") {
      set(null);
      return;
    }
    let ticket = 0;
    const sync = () => {
      const seq = ++ticket;
      const sessionId = element.dataset.conversationSession;
      const change = (workspace) => {
        if (seq === ticket) set(workspace ? { sessionId, workspace } : null);
      };
      change(known.get(sessionId));
      if (sessionId && !known.has(sessionId))
        verify(sessionId).then(change).catch(() => change(null));
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(element, { attributes: true, attributeFilter: ["data-conversation-session"] });
    return () => {
      ticket++;
      observer.disconnect();
    };
  }, [known, verify]);
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("span", { hidden: true, ref }),
    scope === void 0 ? null : scope ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Team, { ...props, ...scope }, scope.sessionId) : children
  ] });
}

// src/client.jsx
var import_jsx_runtime23 = require("react/jsx-runtime");
var name = "wtt-bot-client";
var inject = [
  "slots",
  "locale",
  "layout",
  "uiWorkspace",
  "sessions",
  "workspaces",
  "uiSession",
  "sidebarRight",
  "sidebarRightTabs"
];
var id = "wtt-bot";
async function api(action2, data, signal) {
  const res = await fetch(new URL("api/wtt-bot", document.baseURI), {
    method: "POST",
    signal,
    headers: { "content-type": "application/json", "x-wtt-bot": "1" },
    body: JSON.stringify({ action: action2, ...data })
  });
  const value = await res.json();
  if (!res.ok) throw Error(value.error || "\u8BF7\u6C42\u5931\u8D25");
  return value;
}
function Brand() {
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("img", { src: wattter_agent_default, alt: "", style: { width: 18, height: 18, flex: "none" } });
}
function apply(ctx) {
  const delegated = /* @__PURE__ */ new Set();
  function modeChanged({ detail }) {
    if (!detail?.sessionId) return;
    if (detail.delegated) delegated.add(detail.sessionId);
    else delegated.delete(detail.sessionId);
  }
  window.addEventListener("wtt-delegation", modeChanged);
  ctx.on("dispose", () => window.removeEventListener("wtt-delegation", modeChanged));
  const refreshTeam = /* @__PURE__ */ new Set();
  const drafts = /* @__PURE__ */ new Map();
  const read = /* @__PURE__ */ new Map();
  const onChange = (listener) => {
    refreshTeam.add(listener);
    return () => refreshTeam.delete(listener);
  };
  const navigate = registerPanes(
    ctx,
    async (action2, data, signal) => {
      const result = await api(action2, data, signal);
      const changedMemory = action2 === "team.memory" && data.op !== "list" || data?.portrait && (action2 === "saveMemory" || action2 === "forgetMemory");
      if (action2 === "learning" && data.op === "review" || changedMemory)
        window.dispatchEvent(new CustomEvent("wtt-memory-refresh", { detail: data.sessionId }));
      if (action2 === "bind")
        window.dispatchEvent(new CustomEvent("wtt-space-bound", { detail: data.sessionId }));
      if (action2 === "learning" && data.op !== "status" || changedMemory || ["saveProfile", "deleteProfile", "restoreProfile", "saveDefaults"].includes(action2))
        for (const refresh of refreshTeam) refresh();
      if (action2 === "dispatch.lookup" && result.jobId || ["approve", "start", "retry", "cancel", "project.canvas"].includes(action2) || action2 === "job" && data.wait && !["generating", "publishing"].includes(result.phase))
        for (const refresh of refreshTeam) refresh();
      return result;
    },
    async (sessionId, botId) => {
      const target = await api("team.direct", { sessionId, botId });
      if (ctx.uiSession.adapter.current.getSnapshot().key === sessionId) await activate(target);
    }
  );
  const memberMenus = /* @__PURE__ */ new Map();
  const known = /* @__PURE__ */ new Map();
  const directory = /* @__PURE__ */ new Map();
  const pending = /* @__PURE__ */ new Map();
  function verify(sessionId) {
    if (known.has(sessionId)) return Promise.resolve(known.get(sessionId));
    if (!pending.has(sessionId))
      pending.set(
        sessionId,
        api("owns", { sessionId }).then(({ owned, workspace, directory: initial }) => {
          if (owned) {
            known.set(sessionId, workspace);
            if (initial) directory.set(sessionId, initial);
          }
          return owned ? workspace : null;
        }).finally(() => pending.delete(sessionId))
      );
    return pending.get(sessionId);
  }
  async function activate({ sessionId, workspace, directory: initial }) {
    if (initial) directory.set(sessionId, initial);
    else directory.delete(sessionId);
    await waitForSession(ctx.sessions, sessionId);
    known.set(sessionId, workspace);
    await ctx.uiWorkspace.openSession(sessionId);
    rememberWorkspace(workspace, sessionId);
  }
  function Home() {
    return /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Entry, { api, activate });
  }
  function Channels({ sessionId, close }) {
    const enabled = usePanels(ctx).includes("wtt-creation-workbench");
    const updated = () => {
      for (const refresh of refreshTeam) refresh();
    };
    return /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
      ChannelDialog,
      {
        ...{ enabled, api, sessionId, close, updated },
        visit: async (target) => {
          await activate({ workspace: known.get(sessionId), sessionId: target });
          close();
        }
      }
    );
  }
  function showMembers(sessionId) {
    const input = ctx.get("conversation")?.input;
    const triggers = input?.inputTriggers?.(sessionId);
    if (!triggers || !memberMenus.has(sessionId)) return;
    const keyboard = input.keyboard(sessionId);
    keyboard.focus();
    const { end } = keyboard.caretSpan();
    const { draft, draftRev } = keyboard.snapshot;
    triggers.toggleSource("wtt-bot", {
      trigger: "@",
      query: "",
      quoted: false,
      position: draft.slice(0, end).trim() ? "inline" : "leading",
      span: { start: end, end, draftRev }
    });
  }
  function Dock({ sessionId, team, groupOwner, spaceRequest, clearSpace, renderFactorySlot }) {
    const [request, requestSpace] = (0, import_react25.useState)(null);
    (0, import_react25.useEffect)(() => {
      requestSpace(null);
    }, [sessionId]);
    const [verified, setVerified] = (0, import_react25.useState)(null);
    const [error, setError] = (0, import_react25.useState)("");
    const mine = sessionId && (known.has(sessionId) || verified === sessionId);
    (0, import_react25.useEffect)(() => {
      setError("");
      if (!sessionId || mine) return;
      let live = true;
      verify(sessionId).then((workspace) => {
        if (live && workspace) {
          known.set(sessionId, workspace);
          setVerified(sessionId);
        }
      }).catch((e) => console.warn("WTT Bot \u4F1A\u8BDD\u68C0\u67E5\u5931\u8D25", e.message));
      return () => {
        live = false;
      };
    }, [sessionId, mine]);
    function open(key, target) {
      try {
        setError("");
        if (key === "wtt-creation-workbench" && !target) {
          api("space.list", { sessionId }).then(({ binding }) => navigate(sessionId, key, binding.canvas || void 0)).catch((e) => setError(e.message));
          return;
        }
        navigate(sessionId, key, target);
      } catch (e) {
        setError(e.message);
      }
    }
    (0, import_react25.useEffect)(() => {
      if (!mine || team) return;
      const source = ctx.sessions.binding(sessionId)?.eventSource;
      if (source) return watchCommands(source, open, requestSpace, () => delegated.has(sessionId));
    }, [mine, sessionId, team]);
    if (!mine) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "wtt-bot-dock", role: "group", "aria-label": "WTT Bot", children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
        SpacePicker,
        {
          ...{ api, sessionId, open, groupOwner, renderFactorySlot },
          request: team ? spaceRequest : request,
          clear: team ? clearSpace : () => requestSpace(null)
        },
        sessionId
      ),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "wb-tools", children: !team && ctx.get("conversation")?.input?.inputTriggers && /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(
        import_dsh_client_ui_primitives17.Button,
        {
          size: "sm",
          variant: "ghost",
          "aria-label": "\u70B9\u540D\u6210\u5458",
          title: "\u70B9\u540D\u6210\u5458",
          onMouseDown: (e) => e.preventDefault(),
          onClick: () => showMembers(sessionId),
          children: [
            "@",
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { children: "\u6210\u5458" })
          ]
        }
      ) }),
      error && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { role: "alert", children: error })
    ] });
  }
  function Frame({ children, renderFactorySlot }) {
    return /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
      TeamFrame,
      {
        ...{
          api,
          known,
          verify,
          activate,
          navigate,
          onChange,
          drafts,
          read,
          directory,
          memberMenus
        },
        ctx,
        Channels,
        Tools: Dock,
        renderFactorySlot,
        children
      }
    );
  }
  ctx.slots.inject(
    "conversation.chat.turnTail",
    () => ctx.slots.register({ name: "conversation.chat.turnTail", id }, TurnAnswers)
  );
  ctx.inject(["inputTriggers"], (scope) => {
    scope.effect(
      () => scope.inputTriggers.registerSource({
        trigger: "@",
        name: "wtt-bot",
        order: -10,
        showGroupTitle: false,
        async candidates({ sessionId }, { query, signal }) {
          const roster = memberMenus.get(sessionId);
          if (signal.aborted || !roster) return [];
          const needle = query.trim().toLowerCase();
          return roster.filter(
            (b) => b.enabled && b.id !== "xiaowa" && b.name.toLowerCase().includes(needle)
          ).map((b) => ({
            name: b.name,
            section: "WTT Bot",
            description: b.mission.slice(0, 50),
            value: b.name
          }));
        },
        onPick({ candidate, position, span }) {
          const gap = position === "inline" && span.start === span.end ? " " : "";
          return { text: gap + "@" + candidate.value + " " };
        }
      }),
      "WTT Bot \u6210\u5458\u70B9\u540D"
    );
  });
  ctx.slots.inject(
    "conversation.hero.frame",
    () => ctx.slots.register({ name: "conversation.hero.frame", id, order: -50 }, Frame)
  );
  ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: id }, Home));
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      {
        name: "sidebar.panellist",
        id,
        order: 9,
        label: "WTT Bot"
      },
      Brand
    )
  );
  const ChatTools = import_react25.default.memo(Dock, (old, next) => old.sessionId === next.sessionId);
  ctx.slots.inject(
    "conversation.input.dock",
    () => ctx.slots.register(
      {
        name: "conversation.input.dock",
        id,
        order: 2
      },
      ChatTools
    )
  );
}
/*!
 * QR Code Generator for JavaScript
 * Copyright (c) 2009 Kazuhiko Arase
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const plugin=module.exports;return {...plugin,apply(ctx){ctx.effect(()=>{const node=document.createElement('style');node.textContent="/* 仅在小瓦会话内显示入口，不改工作区、模型菜单或原插件的布局。 */\n.wtt-bot-home {\n  height: 100%;\n  padding: 24px;\n  display: grid;\n  place-items: center;\n  overflow: auto;\n  color: var(--dsw-alias-label-primary, inherit);\n}\n.wtt-bot-home > div {\n  display: flex;\n  flex-direction: column;\n  width: min(100%, 460px);\n  gap: 16px;\n  align-items: stretch;\n}\n.wtt-bot-home > span,\n.wtt-bot-home p {\n  color: var(--dsw-alias-label-secondary, inherit);\n  font-size: 14px;\n}\n.wtt-bot-home img {\n  align-self: center;\n}\n.wtt-bot-home h1 {\n  font-size: 24px;\n  line-height: 1.35;\n  font-weight: 580;\n  margin: 0 0 10px;\n  text-align: center;\n  text-wrap: balance;\n}\n.wtt-bot-home [role='alert'] {\n  color: var(--dsw-alias-state-error-primary, #bf3737);\n}\n.wb-spaces {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  overflow: auto;\n  max-height: min(51vh, 475px);\n  padding: 4px;\n}\n.wb-spaces button {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  width: 100%;\n  padding: 14px;\n  border: 0;\n  border-radius: 12px;\n  cursor: pointer;\n  text-align: left;\n  min-width: 0;\n  background: transparent;\n  font: inherit;\n  font-size: 15px;\n  color: inherit;\n}\n.wb-spaces button span {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.wb-spaces button svg:last-child {\n  opacity: 0.5;\n}\n.wb-spaces button:hover,\n.wb-spaces button:focus-visible {\n  background: color-mix(in srgb, currentColor 6%, transparent);\n}\n.wtt-bot-dock {\n  order: 1;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding: 4px 0 8px;\n  container: wb-dock / inline-size;\n  width: 100%;\n  min-width: 0;\n  font-size: 14px;\n  color: var(--dsw-alias-label-primary, inherit);\n}\n.wtt-bot-dock .wb-tools {\n  display: flex;\n  align-items: center;\n  gap: 3px;\n  flex-wrap: wrap;\n}\n.wtt-bot-dock .wb-tools button {\n  display: inline-flex;\n  align-items: center;\n  height: 34px;\n  gap: 6px;\n  padding-inline: 9px;\n  font-size: 14px;\n}\n.wtt-bot-dock [role='alert'] {\n  width: 100%;\n  color: var(--dsw-alias-state-error-primary, #c34540);\n  overflow-wrap: anywhere;\n}\n.wtt-bot-pane {\n  height: 100%;\n  width: 100%;\n  min-width: 0;\n  overflow: auto;\n  position: relative;\n}\n.wtt-bot-pane > p {\n  padding: 24px;\n}\n\n.wb-tasks {\n  --wb-muted: var(--dsw-alias-label-secondary, #707784);\n  --wb-ink: var(--dsw-alias-label-primary, CanvasText);\n  --wb-line: var(--dsw-alias-border-l2, #d6dbe2);\n  --wb-base: var(--dsw-alias-bg-base, Canvas);\n  --wb-surface: var(--dsw-alias-bg-layer-1, Canvas);\n  --wb-link: color-mix(\n    in srgb,\n    var(--dsw-alias-link, #3675e8) 76%,\n    var(--dsw-alias-label-primary, CanvasText)\n  );\n  --wb-danger: color-mix(in srgb, var(--dsw-alias-state-error-primary, #c34540) 62%, var(--wb-ink));\n  position: relative;\n  height: 100%;\n  overflow: auto;\n  scrollbar-gutter: stable;\n  background: var(--wb-base);\n  color: var(--wb-ink);\n  font-size: 14px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n  container: wb-area / inline-size;\n}\n.wb-tasks :is(header, .wb-row, .wb-actions, .wb-foot) {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n.wb-tasks :is(header, .wb-row) {\n  justify-content: space-between;\n}\n.wb-tasks header,\n.wb-tasks .wb-foot {\n  position: sticky;\n  z-index: 3;\n  background: var(--wb-base);\n}\n.wb-tasks header {\n  top: 0;\n  padding: 12px 18px;\n  border-bottom: 1px solid var(--wb-line);\n}\n.wb-tasks .wb-foot {\n  bottom: 0;\n  padding: 12px 0;\n  border-top: 1px solid var(--wb-line);\n}\n.wb-tasks :is(.wb-content, .wb-block, .wb-stack, .wb-result, .wb-history, .wb-field, .wb-summary) {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  align-items: stretch;\n}\n.wb-tasks .wb-content {\n  max-width: 720px;\n  margin: 0 auto;\n  gap: 16px;\n  padding: 16px 20px;\n}\n.wb-tasks .wb-block + .wb-block {\n  padding-top: 14px;\n  border-top: 1px solid var(--wb-line);\n}\n.wb-tasks h3,\n.wb-tasks p {\n  margin: 0;\n}\n.wb-tasks h3 {\n  font-weight: 600;\n  font-size: 16px;\n  line-height: 1.5;\n}\n.wb-tasks strong {\n  font-weight: 550;\n}\n.wb-tasks small,\n.wb-tasks .wb-field > span:first-child {\n  font-size: 13px;\n  color: var(--wb-muted);\n}\n.wb-tasks :is(.wb-field, .wb-summary, .wb-history) {\n  gap: 5px;\n}\n.wb-tasks .wb-grow,\n.wb-tasks .wb-row > span:first-child {\n  flex: 1;\n  min-width: 0;\n}\n.wb-tasks select,\n.wb-tasks textarea {\n  box-sizing: border-box;\n  font: inherit;\n  min-width: 0;\n  width: 100%;\n  border: 1px solid var(--wb-line);\n  padding: 7px 10px;\n  border-radius: 9px;\n  background: var(--wb-surface);\n  color: inherit;\n  text-overflow: ellipsis;\n}\n.wb-tasks select:disabled {\n  color: var(--wb-muted);\n}\n.wb-tasks textarea {\n  resize: vertical;\n  min-height: 62px;\n}\n.wb-tasks .wb-error {\n  background: color-mix(in srgb, var(--wb-danger) 7%, var(--wb-base));\n  color: var(--wb-danger);\n  padding: 9px 12px;\n  border-radius: 9px;\n}\n.wb-tasks .wb-content > .wb-error:first-child {\n  position: sticky;\n  top: 60px;\n  z-index: 4;\n}\n.wb-tasks .wb-paper,\n.wb-tasks .wb-result {\n  background: var(--wb-surface);\n  color: inherit;\n  padding: 14px;\n  border-radius: 12px;\n  border: 1px solid var(--wb-line);\n}\n.wb-tasks .wb-result[hidden] {\n  display: none;\n}\n.wb-tasks .wb-paper {\n  white-space: pre-wrap;\n  line-height: 1.75;\n  max-height: 48vh;\n  overflow: auto;\n}\n.wb-tasks .wb-result ul {\n  padding-left: 20px;\n  list-style: disc;\n  margin: 0;\n}\n.wb-tasks blockquote {\n  margin: 0;\n  padding: 0 0 0 12px;\n  color: var(--wb-muted);\n  font-size: 13px;\n  border-left: 2px solid var(--wb-line);\n}\n.wb-tasks blockquote small {\n  display: block;\n}\n.wb-tasks .wb-link {\n  font: inherit;\n  font-size: 13px;\n  text-align: left;\n  border: 0;\n  background: none;\n  padding: 0;\n  cursor: pointer;\n  color: var(--wb-link);\n}\n.wb-tasks summary {\n  cursor: pointer;\n  color: var(--wb-muted);\n}\n.wb-tasks [data-state] {\n  font-size: 13px;\n  flex: none;\n  color: var(--wb-muted);\n}\n.wb-tasks :is([data-state='review'], [data-state='completed']) {\n  color: var(--wb-link);\n}\n.wb-tasks :is([data-state='failed'], [data-state='interrupted']) {\n  color: var(--wb-danger);\n}\n@container wb-area (min-width: 460px) {\n  .wb-tasks .wb-field:has(select),\n  .wb-tasks .wb-field:has(input[type='number']) {\n    display: grid;\n    grid-template-columns: minmax(102px, 0.48fr) minmax(0, 1fr);\n    gap: 12px;\n    align-items: center;\n  }\n}\n@container wb-area (max-width: 359px) {\n  .wb-tasks header,\n  .wb-tasks .wb-content {\n    padding-inline: 10px;\n  }\n  .wb-tasks .wb-row {\n    gap: 5px;\n  }\n  .wb-tasks .wb-result {\n    padding: 10px;\n  }\n}\n\n.wb-surface {\n  height: 100%;\n  display: flex;\n  flex-direction: column;\n}\n.wb-original {\n  position: relative;\n  min-height: 0;\n  flex: 1;\n  overflow: auto;\n}\n.wb-related {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 5px 12px;\n  font-size: 13px;\n  color: var(--dsw-alias-label-secondary, #737780);\n  border-bottom: 1px solid var(--dsw-alias-border-l2, #ddd);\n}\n.wb-related > span:first-child {\n  flex: 1;\n  min-width: 0;\n  text-overflow: ellipsis;\n  overflow: hidden;\n  white-space: nowrap;\n}\n.wb-related > span[role='alert'] {\n  color: var(--dsw-alias-state-error-primary, #c34540);\n}\n\n.wb-tasks .wb-launch,\n.wb-tasks .wb-records {\n  display: flex;\n  flex-direction: column;\n}\n.wb-tasks .wb-launch button,\n.wb-tasks button.wb-history {\n  color: inherit;\n  font: inherit;\n  cursor: pointer;\n  border: 0;\n  text-align: left;\n  background: transparent;\n  padding: 14px 10px;\n  border-radius: 10px;\n}\n.wb-tasks .wb-launch button {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.wb-tasks .wb-launch button > span:nth-child(2) {\n  min-width: 0;\n  flex: 1;\n  display: grid;\n  gap: 3px;\n}\n.wb-tasks .wb-launch small {\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.wb-tasks .wb-launch button > svg {\n  color: var(--wb-muted);\n}\n.wb-tasks .wb-icon {\n  display: grid;\n  place-items: center;\n  height: 38px;\n  width: 38px;\n  border-radius: 12px;\n  background: color-mix(in srgb, var(--wb-link) 8%, var(--wb-base));\n  color: var(--wb-link);\n}\n.wb-tasks .wb-launch strong {\n  font-size: 15px;\n}\n.wb-tasks .wb-records .wb-history + .wb-history {\n  position: relative;\n}\n.wb-tasks .wb-records .wb-history + .wb-history:before {\n  content: '';\n  position: absolute;\n  inset: 0 10px auto;\n  border-top: 1px solid var(--wb-line);\n}\n.wb-tasks :is(.wb-launch button, .wb-history):is(:hover, :focus-visible) {\n  background: color-mix(in srgb, currentColor 4%, transparent);\n}\n.wb-tasks .wb-right {\n  margin-left: auto;\n}\n.wb-tasks .wb-meta {\n  color: var(--wb-muted);\n}\n.wb-tasks [data-state] {\n  font-size: 12px;\n  font-weight: 540;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n}\n.wb-tasks [data-state]::before {\n  content: '';\n  display: inline-block;\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n}\n.wb-tasks [data-state='completed'] {\n  color: var(--wb-muted);\n}\n.wb-tasks [data-state='review'] {\n  color: var(--wb-link);\n}\n.wb-tasks .wb-info > div {\n  padding: 8px 0 0;\n}\n.wb-tasks .wb-info summary,\n.wb-tasks .wb-result summary,\n.wb-tasks .wb-link {\n  min-height: 28px;\n  line-height: 1.6;\n}\n.wb-tasks .wb-info summary {\n  font-size: 13px;\n}\n.wb-tasks .wb-working {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.wb-tasks progress {\n  accent-color: var(--wb-link);\n  height: 6px;\n  max-width: 32%;\n}\n.wb-tasks :is(input, textarea, select, button, summary) {\n  scroll-margin-block: 96px;\n}\n.wb-tasks .wb-foot {\n  gap: 10px;\n}\n.wb-tasks .wb-foot button {\n  min-height: 34px;\n}\n.wb-tasks .wb-content > .wb-block > h3,\n.wb-tasks .wb-content > .wb-block:first-child .wb-row h3 {\n  font-size: 17px;\n}\n.wb-tasks .wb-result[data-page] {\n  padding: 18px;\n  gap: 12px;\n}\n.wb-tasks .wb-result[data-page] h3 {\n  font-size: 17px;\n}\n.wb-tasks .wb-result[data-page] small:first-child {\n  font-variant-numeric: tabular-nums;\n}\n.wb-tasks\n  :is(\n    .wb-content,\n    .wb-block,\n    .wb-row,\n    .wb-actions,\n    .wb-field,\n    .wb-stack,\n    .wb-summary,\n    .wb-foot,\n    .wb-result\n  )\n  > * {\n  min-width: 0;\n  max-width: 100%;\n}\n.wb-tasks :is(.wb-history strong, .wb-link) {\n  overflow-wrap: anywhere;\n}\n.wb-tasks .wb-history strong {\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n}\n.wb-tasks .wb-link {\n  white-space: normal;\n}\n.wb-tasks .wb-row [role='switch'] {\n  flex-shrink: 0;\n}\n:is(.wb-tasks, .wtt-bot-home, .wtt-bot-dock)\n  :is(button, select, input, textarea, summary):focus-visible {\n  outline: 2px solid var(--dsw-alias-link, #3675e8);\n  outline-offset: 2px;\n}\n@container wb-area (max-width:380px) {\n  .wb-tasks .wb-result[data-page] {\n    padding: 12px;\n  }\n  .wb-tasks .wb-launch button {\n    padding-inline: 4px;\n  }\n  .wb-tasks .wb-foot small {\n    order: 3;\n    width: 100%;\n  }\n  .wb-tasks .wb-foot button {\n    min-height: 36px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .wb-tasks *,\n  .wtt-bot-dock * {\n    animation-duration: 0.01ms !important;\n    transition-duration: 0.01ms !important;\n    scroll-behavior: auto !important;\n  }\n}\n\n.wb-tasks :is(input, textarea)::placeholder,\n.wb-tasks .wb-model-picker button span {\n  color: var(--wb-muted);\n  opacity: 1;\n}\n\n/* 机器人列表和个人设置沿用任务区与宿主主题。 */\n.wb-tasks {\n  --wt-base: var(--wb-base);\n  --wt-ink: var(--dsw-alias-label-primary, CanvasText);\n  --wb-soft: color-mix(in srgb, var(--wt-ink) 5%, var(--wb-base));\n  --wb-note: color-mix(in srgb, var(--wt-ink) 70%, var(--wb-base));\n}\n.wb-roster {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  gap: 4px;\n}\n.wb-roster > .wb-row {\n  margin-bottom: 12px;\n}\n.wb-roster h4 {\n  font: inherit;\n  font-size: 13px;\n  font-weight: 500;\n  margin: 16px 0 5px;\n  color: var(--wb-note);\n}\n.wb-person-line,\n.wb-person-open,\n.wb-identity,\n.wb-avatar,\n.wb-template-grid button {\n  display: flex;\n  align-items: center;\n  min-width: 0;\n  gap: 8px;\n}\n.wb-person-line {\n  border-radius: 12px;\n  gap: 2px;\n  padding-right: 4px;\n}\n.wb-person-open,\n.wb-avatar,\n.wb-avatars button,\n.wb-template-grid button {\n  border: 0;\n  border-radius: 10px;\n  text-align: left;\n  padding: 8px;\n  background: transparent;\n  color: inherit;\n  cursor: pointer;\n  font: inherit;\n}\n.wb-person-open {\n  flex: 1;\n  gap: 12px;\n  min-height: 60px;\n}\n.wb-person-open > span:nth-child(2) {\n  min-width: 0;\n  flex: 1;\n}\n.wb-person-open strong,\n.wb-tasks .wb-ellip {\n  display: block;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: inherit;\n}\n.wb-tasks .wb-ellip {\n  color: var(--wb-note);\n  margin-top: 2px;\n}\n.wb-person-line:hover,\n.wb-roster > .wb-person-open:hover,\n.wb-avatar:hover,\n.wb-avatars button:hover,\n.wb-template-grid button:hover {\n  background: var(--wb-soft);\n}\n.wb-avatar {\n  gap: 5px;\n  padding: 4px;\n  align-self: flex-end;\n}\n.wb-avatars button {\n  padding: 4px;\n}\n.wb-tasks .wb-chief-presets {\n  gap: 6px;\n}\n.wb-chief-presets button[aria-pressed='true'] {\n  color: var(--wb-link);\n  background: color-mix(in srgb, var(--wb-link) 9%, var(--wb-base));\n  border-color: var(--wb-link);\n}\n.wb-chief-note {\n  display: grid;\n  gap: 4px;\n}\n.wb-chief-note + .wb-chief-note {\n  padding-top: 10px;\n  border-top: 1px solid var(--wb-line);\n}\n.wb-chief-note p {\n  white-space: pre-wrap;\n}\n.wb-chief-note .wb-actions {\n  gap: 4px;\n}\n.wb-chief-note .wb-row small {\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n}\n.wb-identity .wb-field {\n  min-width: 0;\n  flex: 1;\n}\n.wb-profile-title {\n  min-height: 32px;\n}\n.wb-profile-title button {\n  padding-inline: 5px;\n}\n.wb-profile-title h3 {\n  flex: 1;\n  text-align: center;\n}\n.wb-back {\n  display: inline-flex;\n  transform: rotate(180deg);\n}\n.wb-template-grid,\n.wb-permissions {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px;\n}\n.wb-template-grid button {\n  border: 1px solid var(--wb-line);\n  padding: 9px 10px;\n  line-height: 1.35;\n  min-height: 46px;\n  gap: 8px;\n}\n.wb-template-grid button[aria-pressed='true'],\n.wb-avatars button[aria-pressed='true'] {\n  border-color: var(--wb-link);\n  background: color-mix(in srgb, var(--wb-link) 8%, var(--wb-base));\n  box-shadow: inset 0 0 0 1px var(--wb-link);\n  font-weight: 550;\n}\n.wb-mission-label {\n  font-size: 13px;\n  color: var(--wb-note);\n}\n.wb-permissions {\n  column-gap: 30px;\n  row-gap: 6px;\n}\n.wb-permissions .wb-row {\n  min-height: 34px;\n  flex-wrap: nowrap;\n}\n.wb-tasks .wb-foot [role='alert'] {\n  font-size: 13px;\n  max-width: 100%;\n  color: var(--wb-danger);\n}\n.wb-status summary {\n  padding-block: 8px;\n}\n.wb-status .wb-row {\n  padding: 4px 0;\n}\n@container wb-area (min-width:540px) {\n  .wb-template-grid {\n    grid-template-columns: repeat(3, minmax(0, 1fr));\n  }\n}\n@container wb-area (max-width:467px) {\n  .wb-permissions {\n    grid-template-columns: 1fr;\n  }\n  .wb-profile-title h3 {\n    order: -1;\n    flex-basis: 100%;\n    text-align: left;\n  }\n}\n@container wb-area (max-width:330px) {\n  .wb-template-grid button {\n    padding-inline: 6px;\n    gap: 4px;\n    font-size: 13px;\n  }\n  .wb-person-open {\n    gap: 6px;\n    padding-inline: 2px;\n  }\n}\n\n.wb-space-controls,\n.wb-space-row,\n.wb-space-actions {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  min-width: 0;\n}\n.wb-space-controls {\n  max-width: 100%;\n}\n.wb-space-controls button:first-child {\n  min-width: 0;\n  gap: 5px;\n  max-width: min(180px, 42vw);\n}\n.wb-space-controls button:first-child span {\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  overflow: hidden;\n}\n.wb-space-controls button:last-child {\n  color: var(--dsw-alias-label-secondary, inherit);\n  flex: none;\n}\n.wb-space-modal .wb-spaces {\n  max-height: min(39vh, 360px);\n}\n.wb-space-modal .wb-spaces button {\n  padding: 10px;\n  gap: 10px;\n  font-size: 14px;\n}\n.wb-space-modal .wb-space-row button:first-child {\n  flex: 1;\n}\n.wb-space-modal .wb-space-row button:last-child {\n  width: auto;\n  color: var(--wt-secondary);\n  font-size: 13px;\n}\n.wb-space-modal [aria-pressed='true'] {\n  background: var(--wt-tint);\n}\n.wb-space-modal .wt-form {\n  grid-template-columns: minmax(0, 1fr);\n}\n.wb-space-modal small {\n  overflow-wrap: anywhere;\n}\n.wb-space-modal .wt-form .wb-space-check,\n.wb-space-modal fieldset label {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n}\n.wb-space-modal fieldset {\n  border: 1px solid var(--wt-rule);\n  border-radius: 10px;\n  min-width: 0;\n}\n.wb-space-actions {\n  flex-wrap: wrap;\n  border-top: 1px solid var(--wt-rule);\n  padding-top: 10px;\n}\n@container wb-dock (max-width:520px) {\n  .wb-space-controls button {\n    padding-inline: 5px;\n    font-size: 13px;\n  }\n  .wtt-bot-dock .wb-tools button {\n    padding-inline: 4px;\n    font-size: 13px;\n  }\n}\n.wt-modal.wb-space-modal input::placeholder {\n  color: var(--wt-secondary);\n  opacity: 1;\n}\n\n.wb-tasks .wb-steps {\n  display: grid;\n  gap: 8px;\n  padding-block: 8px;\n  overflow-wrap: anywhere;\n}\n.wb-tasks .wb-steps summary {\n  cursor: pointer;\n}\n.wb-tasks .wb-steps details > div {\n  padding: 8px 12px;\n  white-space: pre-wrap;\n}\n\n.wb-tasks .wb-delete {\n  color: var(--wb-danger);\n}\n.wb-tasks .wb-skill-tag {\n  color: var(--wb-link);\n  background: color-mix(in srgb, var(--wb-link) 9%, transparent);\n  border: 0;\n  border-radius: 8px;\n  font-size: 13px;\n  padding: 4px 8px;\n  overflow-wrap: anywhere;\n  max-width: 100%;\n}\n.wb-tasks button.wb-skill-tag,\n.wb-tasks summary {\n  cursor: pointer;\n}\n.wb-tasks .wb-skill-picker > .wb-row {\n  margin: 10px 0;\n}\n.wb-tasks .wb-skill-picker > .wb-row > :first-child {\n  min-width: 0;\n  flex: 1 1 120px;\n}\n.wb-tasks .wb-skill-list {\n  overflow: auto;\n  max-height: min(34vh, 300px);\n}\n.wb-tasks .wb-skill-list label {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  cursor: pointer;\n  padding: 7px;\n  border-radius: 8px;\n}\n.wb-tasks .wb-skill-list label:hover {\n  background: color-mix(in srgb, currentColor 6%, transparent);\n}\n.wb-tasks .wb-skill-list input {\n  width: 16px;\n  height: 16px;\n  flex-shrink: 0;\n}\n.wb-tasks .wb-skill-list span {\n  min-width: 0;\n}\n.wb-tasks .wb-skill-list small.wb-ellip {\n  display: block;\n}\n.wb-tasks .wb-skill-picker summary,\n.wb-tasks .wb-notes summary {\n  color: var(--wb-link);\n}\n.wb-tasks .wb-notes[open] > summary {\n  margin-bottom: 10px;\n}\n.wb-learning,.wb-learning .wb-block,.wb-learning article { display:grid; gap:10px; min-width:0; overflow-wrap:anywhere }\n.wb-learning article { padding-block:10px; border-top:1px solid color-mix(in srgb,currentColor 14%,transparent) }\n.wb-learning .wt-memory { display:flex;align-items:center;gap:6px;flex-wrap:wrap }\n.wb-learning label { display:flex;align-items:center;gap:6px }\n.wb-learning small { line-height:1.55 }\n\n/* 仅由处在主会话的 WTT Bot 挂载，复用宿主字号、前景色和主题。 */\n.wb-tasks .wt-turn-task,\n.wt-layout,\n.wt-modal {\n  --wt-ink: var(--dsw-alias-label-primary, CanvasText);\n  --wt-base: var(--dsw-alias-bg-base, Canvas);\n  --wt-secondary: color-mix(in srgb, var(--wt-ink) 69%, var(--wt-base));\n  --wt-rule: color-mix(in srgb, var(--wt-ink) 11%, var(--wt-base));\n  --wt-light: color-mix(in srgb, var(--wt-ink) 4%, var(--wt-base));\n  --wt-hover: color-mix(in srgb, var(--wt-ink) 7%, var(--wt-base));\n  --wt-blue: color-mix(in srgb, var(--dsw-alias-link, #366fea) 68%, var(--wt-ink));\n  --wt-tint: color-mix(in srgb, #3f7cfe 11%, var(--wt-base));\n  --wt-error: color-mix(in srgb, var(--dsw-alias-state-error-primary, #cf4435) 72%, var(--wt-ink));\n  color: var(--wt-ink);\n  font-size: 14px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n.wt-layout {\n  display: flex;\n  flex: 1;\n  min-width: 0;\n  min-height: 0;\n}\n.wt-layout :is(.wt-sidebar, .wt-main, .wt-post, .wt-foot, .wt-box, .wt-width, .wt-top),\n.wt-modal .wt-sidebar {\n  box-sizing: border-box;\n}\n.wt-layout :is(button, textarea, input, select):focus-visible,\n.wt-modal :is(button, input, select):focus-visible {\n  outline: 2px solid var(--wt-blue);\n  outline-offset: 2px;\n}\n.wt-layout :is(.wt-sidebar, .wt-chat) small,\n.wt-modal small {\n  color: var(--wt-secondary);\n  font-size: 12px;\n  font-weight: 400;\n}\n.wt-layout [role='alert'],\n.wt-modal [role='alert'] {\n  font-size: 13px;\n  color: var(--wt-error);\n  padding: 5px 0;\n}\n.wt-main > .wt-error {\n  padding: 4px 16px;\n}\n.wt-layout .wt-main {\n  flex: 1;\n  min-width: 0;\n  min-height: 0;\n  display: flex;\n  flex-direction: column;\n  position: relative;\n}\n.wt-sidebar {\n  /* 会话列的拖动手柄可能横穿侧栏。让控件在可操作层接收鼠标。 */\n  position: relative;\n  z-index: 1;\n  display: flex;\n  flex-direction: column;\n  flex: none;\n  min-height: 0;\n  width: clamp(196px, 15vw, 248px);\n  border-right: 1px solid var(--wt-rule);\n  padding: 10px 12px;\n  gap: 8px;\n}\n.wt-section,\n.wt-row,\n.wt-person,\n.wt-manage,\n.wt-members,\n.wt-byline,\n.wt-reply,\n.wt-sendrow,\n.wt-picks label,\n.wt-example,\n.wt-actions {\n  display: flex;\n  align-items: center;\n  min-width: 0;\n  gap: 9px;\n}\n.wt-section,\n.wt-form .wt-row {\n  justify-content: space-between;\n}\n.wt-directory {\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n  gap: 3px;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  padding: 4px;\n  flex: 1;\n}\n.wt-section {\n  margin-top: 14px;\n  padding-inline: 8px 0;\n  height: 28px;\n  flex: none;\n}\n.wt-section h3,\n.wt-directory p {\n  font-weight: 500;\n  font-size: 13px;\n  margin: 0;\n  color: var(--wt-secondary);\n}\n.wt-person,\n.wt-manage,\n.wt-example,\n.wt-byline button,\n.wt-menu button {\n  box-sizing: border-box;\n  flex: none;\n  background: transparent;\n  color: inherit;\n  border: 0;\n  cursor: pointer;\n  border-radius: 10px;\n  font: inherit;\n  text-align: left;\n  line-height: 1.5;\n  padding: 8px 9px;\n}\n.wt-person,\n.wt-manage {\n  min-height: 44px;\n  width: 100%;\n}\n.wt-person > span:nth-child(2),\n.wt-members button > span:nth-child(2),\n.wt-top h2,\n.wt-reply > span {\n  min-width: 0;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n  overflow: hidden;\n}\n.wt-person small,\n.wt-top .wt-setting {\n  margin-left: auto;\n  flex: none;\n}\n.wt-manage {\n  padding-left: 14px;\n  color: var(--wt-secondary);\n}\n.wt-person:hover,\n.wt-manage:hover,\n.wt-example:not(:disabled):hover,\n.wt-menu button:hover {\n  background: var(--wt-hover);\n}\n.wt-person[aria-current] {\n  background: var(--wt-tint);\n  font-weight: 550;\n}\n.wt-logo,\n.wt-face {\n  flex: none;\n  object-fit: contain;\n}\n.wt-face {\n  --wt-hue: #4079db;\n  display: inline-grid;\n  place-items: center;\n  border-radius: 35%;\n  background: color-mix(in srgb, var(--wt-hue) 13%, var(--wt-base));\n  color: color-mix(in srgb, var(--wt-hue) 74%, var(--wt-ink));\n}\n.wt-face[data-kind='lesson'] {\n  --wt-hue: #825add;\n}\n.wt-face[data-kind='exam'] {\n  --wt-hue: #138c73;\n}\n.wt-face[data-kind='writer'] {\n  --wt-hue: #356fd7;\n}\n.wt-face[data-kind='analyst'] {\n  --wt-hue: #bd6c28;\n}\n.wt-face[data-kind='reader'] {\n  --wt-hue: #048798;\n}\n.wt-opener {\n  display: flex;\n  padding: 3px 14px 5px;\n}\n.wt-modal.wt-drawer {\n  width: min(310px, 95vw);\n  height: min(660px, 85vh);\n}\n.wt-drawer .wt-sidebar {\n  width: 100%;\n  height: 100%;\n  border: 0;\n}\n.wt-modal {\n  max-width: calc(100vw - 34px);\n}\n.wt-modal .wt-form {\n  display: grid;\n  gap: 14px;\n  padding: 4px 4px 6px;\n  margin: 0 -4px;\n  max-height: calc(100dvh - 185px);\n  overflow-y: auto;\n}\n.wt-modal button.wt-delete-group {\n  margin-inline-end: auto;\n  padding-inline: 4px;\n  color: var(--wt-error);\n}\n.wt-restore-group button {\n  flex: none;\n}\n.wt-restore-group span {\n  min-width: 0;\n}\n@media (max-width: 375px) {\n  .wt-modal button.wt-delete-group,\n  .wt-modal .wt-delete-group ~ button {\n    padding-inline: 6px;\n    font-size: 13px;\n  }\n}\n.wt-form > label {\n  display: grid;\n  gap: 7px;\n}\n.wt-form select {\n  font: inherit;\n  border-radius: 10px;\n  color: inherit;\n  min-height: 35px;\n  padding-inline: 9px;\n  background: var(--wt-base);\n  border: 1px solid var(--wt-rule);\n  width: 100%;\n}\n.wt-picks {\n  overflow-y: auto;\n  max-height: min(35vh, 242px);\n  border: 1px solid var(--wt-rule);\n  padding: 5px;\n  border-radius: 12px;\n}\n.wt-picks label {\n  cursor: pointer;\n  padding: 6px 7px;\n  border-radius: 7px;\n}\n.wt-picks label:hover {\n  background: var(--wt-light);\n}\n.wt-picks input {\n  accent-color: var(--wt-blue);\n  width: 16px;\n  height: 16px;\n  flex: none;\n  margin: 0 2px;\n}\n.wt-chat {\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n  height: 100%;\n  min-width: 0;\n  container: wt-chat/inline-size;\n  background: var(--wt-base);\n}\n.wt-top {\n  padding: 7px 24px 10px;\n  border-bottom: 1px solid var(--wt-rule);\n  flex: none;\n}\n.wt-top h2 {\n  font-size: 16px;\n  font-weight: 600;\n  margin: 0;\n}\n.wt-top .wt-row > small {\n  white-space: nowrap;\n}\n.wt-members {\n  flex-wrap: wrap;\n  gap: 4px 5px;\n  margin-top: 8px;\n  max-height: 90px;\n  overflow-y: auto;\n  padding: 3px;\n}\n.wt-members button {\n  background: var(--wt-light);\n  border-radius: 30px;\n  max-width: 100%;\n}\n.wt-members button small {\n  color: var(--wt-blue) !important;\n  font-weight: 500 !important;\n}\n.wt-flow {\n  flex: 1;\n  min-height: 0;\n  overflow-y: auto;\n  scrollbar-gutter: stable;\n  overscroll-behavior: contain;\n  padding: 15px 0 6px;\n  display: flex;\n  flex-direction: column;\n}\n.wt-flow:focus-visible {\n  outline: 1px solid var(--wt-blue);\n  outline-offset: -2px;\n}\n.wt-width {\n  width: min(100% - 48px, 806px);\n  margin-inline: auto;\n}\n.wt-flow .wt-width {\n  flex: none;\n}\n.wt-flow[data-away='false'] {\n  overflow-anchor: none;\n}\n.wt-flow .wt-width:has(.wt-empty) {\n  margin-block: auto;\n}\n.wt-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  text-align: center;\n  gap: 11px;\n  padding-block: 20px;\n}\n.wt-empty h3 {\n  font-size: 22px;\n  font-weight: 580;\n  margin: 0;\n}\n.wt-empty p {\n  margin: 0;\n  color: var(--wt-secondary);\n  max-width: 440px;\n  text-wrap: balance;\n  white-space: pre-wrap;\n}\n.wt-example {\n  border: 1px solid var(--wt-rule);\n  margin-top: 10px;\n  border-radius: 18px;\n  padding-inline: 14px;\n  font-size: 13px;\n  color: var(--wt-secondary);\n}\n.wt-example svg {\n  flex: none;\n}\n.wt-example:disabled {\n  cursor: default;\n}\n.wt-post {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  padding: 9px 0 12px;\n}\n.wt-post[data-from='me'] {\n  justify-content: flex-end;\n}\n.wt-post[data-from='me'] .wt-copy {\n  display: flex;\n  align-items: flex-end;\n  flex-direction: column;\n  max-width: 86%;\n}\n.wt-post .wt-copy {\n  flex: 1;\n  min-width: 0;\n}\n.wt-copy [data-markdown-variant] {\n  min-width: 0;\n  overflow-x: auto;\n  white-space: normal;\n  line-height: 1.7;\n}\n.wt-byline {\n  font-size: 14px;\n  min-height: 26px;\n  margin-bottom: 4px;\n}\n.wt-byline button,\n.wt-byline strong {\n  font-weight: 550;\n  padding: 0;\n}\n.wt-byline button:hover {\n  color: var(--wt-blue);\n}\n.wt-byline time {\n  font-size: 12px;\n  color: var(--wt-secondary);\n}\n.wt-byline small:first-of-type {\n  color: var(--wt-blue);\n  background: var(--wt-tint);\n  border-radius: 6px;\n  padding: 1px 6px;\n}\n.wt-bubble {\n  max-width: 100%;\n  background: var(--wt-tint);\n  border-radius: 15px 4px 15px 15px;\n  padding: 10px 16px;\n  white-space: pre-wrap;\n  line-height: 1.65;\n  font-size: 15px;\n}\n.wt-sending {\n  margin-left: auto;\n  width: fit-content;\n  opacity: 0.72;\n}\n.wt-typing {\n  font-size: 13px;\n  color: var(--wt-secondary);\n}\n.wt-actions {\n  gap: 1px;\n  flex-wrap: wrap;\n  margin-top: 4px;\n}\n.wt-actions button {\n  font-size: 12px;\n  color: var(--wt-secondary);\n}\n.wt-actions button:has(svg) {\n  padding-inline: 6px;\n}\n.wt-actions button:hover {\n  color: var(--wt-ink);\n}\n.wt-reply,\n.wt-copy blockquote {\n  margin: 0 0 5px;\n  padding: 4px 10px;\n  border-left: 2px solid var(--wt-blue);\n  background: var(--wt-light);\n  font-size: 13px;\n  color: var(--wt-secondary);\n  max-width: 100%;\n}\n.wt-reply {\n  justify-content: space-between;\n}\n.wt-foot {\n  flex: none;\n  position: relative;\n  padding: 6px 0 22px;\n  background: var(--wt-base);\n}\n.wt-foot .wt-bottom {\n  position: absolute;\n  bottom: 100%;\n  left: 50%;\n  transform: translateX(-50%);\n  background: var(--wt-base);\n  box-shadow: 0 3px 10px #0001;\n}\n.wt-box {\n  position: relative;\n  border: 1px solid var(--wt-rule);\n  border-radius: 20px;\n  background: var(--wt-base);\n  padding: 12px;\n  box-shadow: 0 2px 15px #00000009;\n}\n.wt-box:focus-within {\n  border-color: color-mix(in srgb, var(--wt-blue) 48%, var(--wt-rule));\n}\n.wt-box textarea {\n  display: block;\n  width: 100%;\n  box-sizing: border-box;\n  padding: 4px 5px;\n  min-height: 58px;\n  max-height: 25vh;\n  resize: none;\n  outline: none !important;\n  border: 0;\n  color: inherit;\n  background: none;\n  font: inherit;\n  line-height: 1.65;\n  font-size: 15px;\n}\n.wt-box textarea::placeholder {\n  color: var(--wt-secondary);\n}\n.wt-sendrow {\n  gap: 6px;\n  flex-wrap: wrap;\n  margin-top: 5px;\n}\n.wt-sendrow small {\n  margin-left: auto;\n  white-space: normal;\n  max-width: 65%;\n  text-align: right;\n}\n.wt-sendrow button.wt-round[aria-pressed='true'] {\n  background: var(--wt-tint);\n  color: var(--wt-blue);\n}\n.wt-sendrow .wt-warn {\n  color: var(--wt-error) !important;\n}\n.wt-sendrow .wt-send {\n  border-radius: 50%;\n  padding: 0;\n  width: 34px;\n  height: 34px;\n  flex: none;\n  margin-left: 5px;\n}\n.wt-foot > .wt-width {\n  position: relative;\n}\n.wt-menu {\n  position: absolute;\n  bottom: calc(100% + 8px);\n  left: 0;\n  z-index: 5;\n  border-radius: 14px;\n  max-height: min(36vh, 286px);\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  padding: 6px;\n  box-shadow: 0 6px 26px #0002;\n  background: var(--wt-base);\n  border: 1px solid var(--wt-rule);\n  width: min(252px, 95%);\n}\n.wt-menu button {\n  display: flex;\n  align-items: center;\n  width: 100%;\n  gap: 10px;\n  min-height: 39px;\n}\n.wt-menu button[aria-selected='true'] {\n  background: var(--wt-tint);\n}\n@container wt-chat (max-width:540px) {\n  .wt-top {\n    padding: 6px 10px;\n  }\n  .wt-row {\n    gap: 6px;\n  }\n  .wt-top .wt-row > small,\n  .wt-setting span,\n  .wt-top > .wt-row > :is(.wt-face, .wt-logo) {\n    display: none;\n  }\n  .wt-width {\n    width: calc(100% - 24px);\n  }\n  .wt-sendrow {\n    gap: 2px;\n  }\n  .wt-box {\n    padding: 8px;\n  }\n  .wt-foot {\n    padding-bottom: 10px;\n  }\n  .wt-sendrow button:not(.wt-send) {\n    padding-inline: 6px;\n  }\n  .wt-post {\n    gap: 8px;\n  }\n  .wt-flow {\n    padding: 6px 0;\n  }\n  .wt-post .wt-face,\n  .wt-post .wt-logo {\n    width: 24px !important;\n    height: 24px !important;\n  }\n  .wt-members {\n    max-height: 72px;\n  }\n  .wt-sendrow small {\n    flex: 1;\n    min-width: 70px;\n  }\n}\n\n/* 仅在团队对话里收起宿主空轨迹切换行。保留原生窗口控件和右栏入口。 */\n[data-phase]:has([data-conversation-variant='main'] .wt-chat)\n  > [data-slot]\n  > header[data-window-drag] {\n  min-height: 0;\n  padding-bottom: 8px;\n}\n[data-phase]:has([data-conversation-variant='main'] .wt-chat)\n  > [data-slot]\n  > header[data-window-drag]\n  div:has(> [data-conversation-tabs]) {\n  display: none;\n}\n.wt-loading {\n  margin: auto;\n  color: var(--wt-secondary);\n}\n.wt-post:nth-last-child(n + 11) .wt-copy {\n  content-visibility: auto;\n  contain-intrinsic-block-size: auto 92px;\n}\n\n.wt-section .wt-add-bot {\n  gap: 3px;\n  font-size: 13px;\n  color: var(--wt-blue);\n  padding-inline: 5px;\n}\n.wt-face[data-kind='custom'] {\n  --wt-hue: #7155c7;\n}\n.wt-face[data-kind='initial'] {\n  --wt-hue: #bf4275;\n}\n.wt-face[data-kind='initial'] b {\n  font-weight: 600;\n  line-height: 1;\n}\n\n/* 管理与第三方连接。菜单、弹窗与状态点由 DSH 提供。 */\n.wt-manage > svg:last-child {\n  margin-left: auto;\n  transform: rotate(180deg);\n}\n.wt-manage[aria-expanded='true'] {\n  background: var(--wt-hover);\n  color: var(--wt-ink);\n}\n.wt-modal.wt-channels {\n  width: min(478px, 100%);\n  max-height: 100%;\n}\n.wt-channels .wt-form {\n  padding-bottom: 12px;\n  max-height: calc(100dvh - 190px);\n  min-width: 0;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 16px;\n  overscroll-behavior: contain;\n  scrollbar-width: thin;\n}\n.wt-channels\n  :is(\n    .wt-receiver,\n    .wt-channel-title,\n    .wt-channel-commit,\n    .wt-channel-visit,\n    .wt-channel-phase,\n    .wt-pin,\n    .wt-channel-location\n  ) {\n  display: flex;\n  min-width: 0;\n  align-items: center;\n  gap: 10px;\n}\n.wt-channels .wt-channel-title {\n  padding-block: 5px 16px;\n  border-bottom: 1px solid var(--wt-rule);\n}\n.wt-channel-title strong {\n  font-size: 16px;\n  font-weight: 600;\n}\n.wt-channel-title small {\n  display: block;\n  line-height: 1.55;\n}\n.wt-channels .wt-channel-title > div {\n  flex: 1;\n}\n.wt-channel-title .wt-channel-icon {\n  flex: none;\n  height: 38px;\n  width: 38px;\n  border-radius: 12px;\n  display: grid;\n  place-items: center;\n  color: color-mix(in srgb, #12a658 68%, var(--wt-ink));\n  background: color-mix(in srgb, #16b862 12%, var(--wt-base));\n}\n.wt-channel-title .wt-channel-phase {\n  font-size: 13px;\n  gap: 6px;\n  max-width: 36%;\n}\n.wt-channels .wt-channel-pair {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px;\n}\n.wt-channels .wt-receiver,\n.wt-channels .wt-channel-location {\n  flex-direction: column;\n  align-items: stretch;\n}\n.wt-channels label {\n  display: grid;\n  min-width: 0;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 7px;\n  font-weight: 500;\n}\n.wt-channels select {\n  min-width: 0;\n  max-width: 100%;\n  font-weight: 400;\n  text-overflow: ellipsis;\n}\n.wt-channels .wt-channel-location {\n  background: var(--wt-light);\n  padding: 10px 13px;\n  border-radius: 10px;\n  gap: 4px;\n}\n.wt-channels .wt-channel-visit {\n  justify-content: flex-end;\n}\n.wt-channels .wt-channel-commit {\n  justify-content: space-between;\n}\n.wt-channels .wt-channel-commit button {\n  flex: none;\n}\n.wt-channels .wt-channel-commit small {\n  color: var(--wt-ink);\n}\n.wt-channels .wt-pin {\n  align-items: end;\n}\n.wt-pin label {\n  flex: 1;\n}\n.wt-channel-settings summary {\n  list-style-position: inside;\n  font-size: 13px;\n  cursor: pointer;\n  color: var(--wt-secondary);\n  padding-block: 3px;\n}\n.wt-channel-settings[open] summary {\n  margin-bottom: 10px;\n}\n.wt-channel-settings .wt-channel-path {\n  user-select: text;\n  overflow-wrap: anywhere;\n}\n.wt-channel-settings button.wt-channel-danger {\n  color: var(--wt-error);\n}\n.wt-channel-settings summary:focus-visible {\n  outline: 2px solid var(--wt-blue);\n  outline-offset: 2px;\n}\n.wt-channels .wt-qr {\n  display: grid;\n  justify-items: center;\n  gap: 8px;\n}\n.wt-channels .wt-qr img {\n  max-width: 100%;\n  width: min(210px, 44vh);\n  height: auto;\n  background: white;\n  border-radius: 12px;\n  image-rendering: pixelated;\n}\n@media (max-width: 475px) {\n  .wt-channels .wt-channel-pair {\n    grid-template-columns: minmax(0, 1fr);\n  }\n  .wt-channel-title .wt-channel-icon {\n    display: none;\n  }\n  .wt-channels .wt-channel-title {\n    gap: 6px;\n  }\n  .wt-channels .wt-channel-commit {\n    align-items: stretch;\n    flex-direction: column;\n  }\n}\n\n/* 目录与搜索共用一个滚动区域。 */\n.wt-sidebar .wt-search input::placeholder { color: var(--wt-secondary); opacity: 1; }\n.wt-search { display: flex; align-items: center; gap: 2px; flex: none; min-width: 0; }\n.wt-search > :first-child, .wt-search input { width: 100%; min-width: 0; box-sizing: border-box; }\n.wt-search > button { flex: none; padding-inline: 6px; }\n.wt-directory { scrollbar-width: thin; padding: 0 2px; }\n.wt-directory .wt-section { margin: 4px 0 0; gap: 1px; padding: 0; height: 32px; }\n.wt-directory .wt-section button, .wt-toggle-team {\n  padding-inline: 7px;\n  color: var(--wt-secondary);\n}\n.wt-directory .wt-match, .wt-directory p {\n  margin: 8px 6px 4px;\n  color: var(--wt-secondary);\n  font-size: 13px;\n  font-weight: 500;\n}\n.wt-directory > p { margin: 0 0 6px 28px; font-size: 12px; }\n.wt-toggle-team {\n  display: flex;\n  flex: 1;\n  align-items: center;\n  gap: 6px;\n  height: 100%;\n  font: inherit;\n  font-weight: 500;\n  font-size: 13px;\n  border: none;\n  border-radius: 7px;\n  background: transparent;\n  cursor: pointer;\n}\n.wt-toggle-team[aria-expanded=false] svg { transform: rotate(-90deg); }\n.wt-toggle-team small { margin-left: auto; color: var(--wt-blue); }\n.wt-toggle-team:hover { background: var(--wt-hover); color: var(--wt-ink); }\n.wt-directory .wt-chief-row {\n  display: flex;\n  align-items: center;\n  flex: none;\n  gap: 2px;\n}\n.wt-chief-row .wt-person {\n  flex: 1;\n  width: auto;\n  gap: 6px;\n}\n.wt-chief-row > button:last-child {\n  flex: none;\n  padding-inline: 7px;\n  color: var(--wt-secondary);\n}\n.wt-history .wt-past-row > span:last-child { flex: none; }\n.wt-history .wt-past-row > span:last-child button { padding-inline: 7px; }\n.wt-directory .wt-person {\n  padding: 5px 7px;\n  min-height: 39px;\n}\n.wt-history { flex: none; }\n.wt-history .wt-section { padding-left: 6px; }\n.wt-history .wt-section button { font-size: 12px; }\n.wt-past { padding: 1px 3px; }\n.wt-past h4, .wt-past p {\n  font-size: 12px;\n  font-weight: 400;\n  color: var(--wt-secondary);\n  margin: 7px 0 3px 6px;\n}\n.wt-past-row {\n  display: flex;\n  align-items: center;\n  min-height: 36px;\n  border-radius: 9px;\n}\n.wt-past-row:hover, .wt-past-row:focus-within { background: var(--wt-hover); }\n.wt-past-row[data-selected=true] { background: var(--wt-tint); font-weight: 550; }\n.wt-past-row > span:first-child, .wt-past-title {\n  flex: 1;\n  min-width: 0;\n  text-align: left;\n  background: none;\n  border: none;\n  color: inherit;\n  font: inherit;\n  font-size: 13px;\n  padding: 8px 5px 8px 8px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.wt-past-title { cursor: pointer; }\n.wt-past-row > button:last-child { flex: none; padding-inline: 6px; color: var(--wt-secondary); }\n\n.wt-channels .wt-platforms {\n  display:grid;\n  grid-template-columns:repeat(4,minmax(0,1fr));\n  padding:4px;\n  gap:3px;\n  border-radius:12px;\n  background:var(--wt-tint);\n}\n.wt-platforms button {\n  min-width:0;\n  padding-inline:3px;\n  font-size:13px;\n  gap:4px;\n}\n.wt-platforms button[aria-pressed=\"true\"] {\n  background:var(--dsw-alias-bg-base,Canvas);\n  color:var(--wt-blue);\n  box-shadow:0 1px 3px #0001;\n}\n.wt-channels .wt-im-pin {\n  background:var(--wt-tint);\n  padding:12px;\n  display:grid;\n  gap:6px;\n  border-radius:10px;\n}\n.wt-im-pin code {font-size:17px;user-select:all}\n.wt-channels a {color:var(--wt-blue)}\n@media (max-width: 430px) {\n  .wt-channels .wt-form {gap:12px}\n  .wt-channels .wt-platforms {grid-template-columns:repeat(3,minmax(0,1fr))}\n}\n\n.wt-turn-task {\n  margin: 12px 0 20px;\n  padding: 14px 16px;\n  border: 1px solid var(--wt-rule);\n  border-radius: 16px;\n  background: var(--wt-light);\n  color: var(--wt-ink);\n  max-width: 640px;\n  font-size: 14px;\n}\n.wt-turn-task :is(.wt-plan-heading,.wt-step,.wt-step-actions) {\n  display:flex;\n  flex-wrap:wrap;\n  align-items:center;\n  gap:8px;\n}\n.wb-tasks .wt-turn-task details {margin:4px 0 10px}\n.wt-chat .wt-discussion {margin:-12px 0 20px 16px;font-size:14px}\n.wt-turn-task .wt-process {margin-block-start:8px}\n.wt-turn-task summary,.wt-chat .wt-discussion > summary {cursor:pointer;min-height:32px;line-height:32px;color:var(--wt-blue);overflow-wrap:anywhere}\n.wt-turn-task summary:focus-visible,.wt-chat .wt-discussion > summary:focus-visible {outline:2px solid var(--wt-blue);outline-offset:2px}\n.wt-turn-task .wt-step-actions button {max-width:100%;white-space:normal;overflow-wrap:anywhere;height:auto;min-height:32px}\n.wt-turn-task details>small {display:block;overflow-wrap:anywhere}\n.wt-turn-task .wt-batches {\n  display:flex;\n  flex-wrap:wrap;\n  align-items:center;\n  gap:6px;\n  margin-top:10px;\n  overflow-wrap:anywhere;\n}\n.wt-turn-task .wt-batches > div {flex:1 0 154px}\n.wt-turn-task .wt-batches :is(span,small) {color:var(--wt-secondary);font-size:13px}\n.wt-turn-task .wt-batches button {min-height:32px;max-width:100%;height:auto;white-space:normal}\n.wt-turn-task .wt-plan-heading b {min-width:0;overflow-wrap:anywhere}\n.wt-turn-task [role=alert] {overflow-wrap:anywhere}\n.wb-tasks .wt-turn-task details p {margin:4px 0 8px;white-space:pre-wrap}\n.wt-turn-task .wt-plan-heading {justify-content:space-between;margin-bottom:8px}\n.wt-turn-task [role=status]{font-size:13px;color:var(--wt-blue)}\n.wt-turn-task .wt-step {\n  width:100%; padding:9px 5px; border:0; border-radius:9px;\n  font:inherit; color:inherit; text-align:left; background:none;\n}\n.wt-turn-task .wt-step:enabled {cursor:pointer}\n.wt-turn-task .wt-step:enabled:hover {background:var(--wt-hover)}\n.wt-turn-task .wt-step span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere}\n.wt-turn-task .wt-step small {display:block;color:var(--wt-secondary);font-size:13px;margin-top:2px}\n.wt-turn-task .wt-step span:first-child {border-radius:50%;display:grid;place-items:center;width:22px;height:22px;background:var(--wt-hover)}\n.wt-turn-task [data-done=true] {color:var(--wt-blue);font-weight:700}\n.wt-turn-task .wt-step-actions {border-top:1px solid var(--wt-rule);margin-top:8px;padding-top:12px}\n.wt-turn-task .wt-target-list {max-height:min(35vh,280px);overflow:auto;padding:12px 3px 4px}\n.wt-turn-task .wt-target-list button {text-align:start}\n.wt-turn-task .wt-target-list svg {flex:none}\n.wt-turn-task [role=alert] {color:var(--wt-error)}\n.wt-turn-task button:focus-visible {outline:2px solid var(--wt-blue)}\n.wt-sidebar .wt-records {width:100%;justify-content:flex-start;gap:9px;min-height:36px}\n.wt-modal .wt-extension {display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--wt-rule)}\n.wt-modal .wt-extension small {flex:none}\n.wt-modal .wt-extension span {min-width:0;overflow-wrap:anywhere}\n.wt-modal .wt-extension span small {display:block;line-height:1.6;color:var(--wt-secondary)}\n.wt-modal details p {overflow-wrap:anywhere}\n\n.wt-turn-task .wt-reason { margin: 6px 4px; color: var(--wt-secondary); font-size: 13px; }\n.wt-turn-task .wt-reason summary { cursor: pointer; width: fit-content; padding: 5px 0; }\n.wt-turn-task .wt-reason p { margin: 3px 0; }\n\n.wt-chat .wt-inbox {\n  max-height: min(230px,30vh);\n  overflow:auto;\n  overflow-wrap:anywhere;\n}\n.wt-chat .wt-decision {\n  display: flex;\n  gap: 8px;\n  flex-wrap: wrap;\n  align-items: center;\n  padding: 12px;\n  margin-bottom: 8px;\n  border: 1px solid var(--wt-rule);\n  border-radius: 14px;\n  min-width:0;\n}\n.wt-chat .wt-decision b {\n  flex-basis: 100%;\n  font-size: 14px;\n}\n.wt-chat .wt-decision small {\n  flex-basis: 100%;\n}\n.wt-chat .wt-decision button {\n  max-width: 100%;\n  white-space: normal;\n  overflow-wrap: anywhere;\n}\n\n.wt-modal.wt-approval {width:min(540px,94vw)}\n.wt-approval fieldset {display:grid;gap:12px;min-width:0;padding:0;border:0;margin:0}\n.wt-approval fieldset>label {display:grid;gap:5px}\n.wt-approval textarea {font:inherit;resize:vertical;color:inherit;background:var(--wt-base);padding:9px;border:1px solid var(--wt-rule);border-radius:9px;min-width:0}\n.wt-approval .wt-old-list {max-height:23vh;overflow:auto;margin-top:6px}\n.wt-approval .wt-old-list label,.wt-approval .wt-form>.wt-risk {display:flex;align-items:baseline;gap:9px;padding:7px 4px;cursor:pointer}\n.wt-approval .wt-old-list label:hover {background:var(--wt-light)}\n.wt-approval .wt-risk {color:var(--wt-error)}\n.wt-approval .wt-row {justify-content:flex-end;gap:10px;flex-wrap:wrap}\n\n.wt-memory {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  max-width: 100%;\n  font-size: 13px;\n}\n.wt-memory[data-receipt] {\n  margin: 8px 0;\n  padding: 8px 12px;\n  border: 1px solid var(--wt-rule, currentColor);\n  border-radius: 12px;\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n.wt-memory[data-receipt] > div {\n  flex-basis: 100%;\n}\n.wt-note,\n.wt-memory-edit {\n  display: grid;\n  gap: 8px;\n  overflow-wrap: anywhere;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--wt-rule, currentColor);\n}\n.wt-memory-edit textarea {\n  box-sizing: border-box;\n  width: 100%;\n  font: inherit;\n  color: inherit;\n  background: transparent;\n  padding: 8px;\n  border: 1px solid currentColor;\n  border-radius: 8px;\n}\n.wt-top .wt-memory {\n  flex: none;\n}\n\n.wt-turn-task.wt-plan-problem .wt-plan-heading {align-items:baseline}\n.wt-turn-task.wt-plan-problem [role=status] {color:var(--wt-secondary)}\n.wt-turn-task.wt-plan-problem h4 {margin:16px 0 4px;font-size:inherit}\n.wt-turn-task.wt-plan-problem p {margin:10px 0;white-space:pre-wrap}\n.wt-turn-task.wt-plan-problem label {display:block;margin:16px 0 10px}\n.wt-turn-task.wt-plan-problem textarea {\n  display:block;width:100%;box-sizing:border-box;resize:vertical;min-height:78px;\n  margin-top:6px;padding:9px 11px;color:inherit;background:var(--wt-base);\n  font:inherit;border:1px solid var(--wt-secondary);border-radius:9px;\n}\n.wt-turn-task.wt-plan-problem textarea:focus-visible {outline:2px solid var(--wt-blue)}\n.wt-turn-task.wt-plan-problem .wt-step-actions {margin-top:14px}\n\n.wb-tasks .wb-content article.wt-turn-task {\n  box-sizing:border-box;width:100%;max-width:100%;min-width:0;\n}\n.wb-tasks .wb-content article.wt-turn-task > small {display:block;margin-block:6px}\n.wb-tasks .wb-content article.wt-turn-task .wt-step-actions {justify-content:flex-start}\n.wt-turn-task .wt-result {\n  max-height: min(52vh, 560px);\n  overflow: auto;\n  overflow-wrap: anywhere;\n  line-height: 1.65;\n  padding: 4px 6px 12px 0;\n  border-bottom: 1px solid var(--wt-rule);\n}\n.wt-turn-task .wt-result :is(h1,h2,h3) { font-size: 1.08em; line-height: 1.45; }\n.wt-turn-task .wt-result h1 { font-size: 1.2em; }\n.wt-turn-task .wt-result[data-chat] {max-height:none;overflow:visible}\n.wt-turn-task .wt-result .wt-text-preview {max-height:min(52vh,560px);overflow:auto}\n.wt-turn-task .wt-result .wt-actions {gap:8px;margin-top:8px}\n\n.wt-earlier {\n  position: relative;\n  max-width: var(--dsh-chat-content-width, 760px);\n  margin-inline: auto;\n  color: var(--wt-secondary);\n  overflow-anchor: none;\n}\n.wt-earlier > [role] { text-align: center; font-size: 13px; }\n.wt-earlier > [role=status] { position: absolute; inset: 0 0 auto; pointer-events: none; }\n.wt-transcript { border-bottom: 1px solid var(--wt-rule); padding-bottom: 12px; }\n.wt-transcript-topic {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 4px 0;\n  font-size: 13px;\n}\n.wt-transcript-topic span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.wt-transcript-topic button { flex: none; }\n.wt-transcript-line { color: var(--wt-ink); padding: 10px 0; overflow-wrap: anywhere; }\n.wt-transcript-line small { display: block; margin-bottom: 6px; color: var(--wt-secondary); }\n.wt-transcript-line[data-user=true] { width: fit-content; max-width: 85%; margin-left: auto; }\n.wt-transcript-line[data-user=true] small { text-align: right; }\n\n.wt-modal.wt-agent-map {\n  width: min(520px, 94vw);\n  overflow-wrap: anywhere;\n}\n.wt-agent-map details {\n  border-top: 1px solid var(--wt-rule);\n}\n.wt-agent-map summary {\n  cursor: pointer;\n  padding: 12px 0;\n}\n.wt-agent-map summary small { margin-inline-start: 12px; }\n.wt-agent-map small, .wt-agent-map dt { color: var(--wt-secondary); }\n.wt-agent-map dl {\n  display: grid;\n  grid-template-columns: minmax(6em, 30%) 1fr;\n  gap: 8px;\n}\n.wt-agent-map dd { margin: 0; }\n\n.wt-files {\n  display: grid;\n  justify-items: start;\n  gap: 10px;\n  margin-block: 12px;\n}\n.wt-files details { width: 100%; }\n.wt-files summary { cursor: pointer; font-size: 13px; }\n.wt-files details > div { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }\n.wt-files details button {\n  display: grid;\n  gap: 4px;\n  padding: 8px;\n  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);\n  border-radius: 8px;\n  align-content: center;\n  cursor: pointer;\n  font-size: 13px;\n}\n.wt-files details button:hover { background: color-mix(in srgb, currentColor 6%, transparent); }\n.wt-files img { width: 116px; height: 76px; object-fit: contain; }\n";document.head.append(node);return ()=>node.remove()});return plugin.apply(ctx)}}}});