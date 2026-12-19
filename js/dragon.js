import { MASCOT_PARTS } from './rewards.js';
import { createMascot } from './mascot.js';

const PARTS = [
  `<path d="M92 134 C72 132 64 148 45 145 C35 143 30 134 34 125 C20 132 21 148 32 156 C50 170 76 156 99 153 Z" fill="#b63a33"/>
   <path d="M33 126 L22 119 L24 132 L15 138 L29 141 Z" fill="#ee7a43"/>`,
  `<path d="M132 118 C119 88 95 59 64 50 C75 67 72 82 63 94 C78 90 91 95 95 108 C108 102 121 111 126 124 Z" fill="#b33232"/>
   <path d="M75 58 Q103 78 114 105 M64 94 Q89 82 114 105 M95 108 Q103 97 114 105" fill="none" stroke="#f59a69" stroke-width="2"/>`,
  `<path d="M103 144 L99 174 Q98 182 107 182 H119 Q124 182 123 176 L125 151 M147 149 L147 174 Q147 182 156 182 H167 Q172 182 170 175 L173 145" fill="#982d2d"/>
   <path d="M101 177 H121 M148 177 H169" fill="none" stroke="#f8b17d" stroke-width="3"/>`,
  `<path d="M79 129 C79 106 99 97 126 99 C150 99 171 106 181 121 C190 137 180 153 163 158 C141 165 114 163 96 153 C85 148 79 140 79 129 Z" fill="url(#dragon-scales)"/>
   <path d="M104 139 Q127 128 162 140 Q158 154 143 157 Q119 160 105 151 Z" fill="#f3a268" stroke="none"/>
   <path d="M116 146 Q134 142 154 147" fill="none" stroke="#d2764c" stroke-width="1.5"/>`,
  `<path d="M133 120 C124 98 110 75 84 68 C90 81 87 94 78 105 C90 101 101 108 104 118 C115 112 127 119 133 129 Z" fill="#ed7452"/>
   <path d="M90 73 Q109 90 120 115 M79 105 Q100 94 120 115 M104 118 Q109 108 120 115" fill="none" stroke="#a63532" stroke-width="2"/>`,
  `<path d="M111 151 L109 176 Q109 184 118 184 H130 Q135 184 133 177 L136 157 M163 149 L162 176 Q162 184 171 184 H182 Q187 184 185 177 L188 139" fill="url(#dragon-scales)"/>
   <path d="M111 178 H132 M163 178 H184" fill="none" stroke="#ffd0a5" stroke-width="3"/>`,
  `<path d="M159 120 C170 108 171 94 174 79 L199 82 C196 99 202 113 190 135 C184 146 169 147 161 141 Z" fill="url(#dragon-scales)"/>
   <path d="M174 80 C174 62 187 52 202 55 C214 57 220 67 219 79 C229 81 236 87 235 96 C234 106 223 111 212 108 L196 104 C182 101 174 93 174 80 Z" fill="url(#dragon-scales)"/>
   <path d="M214 91 C224 87 234 90 235 96 C234 105 224 109 215 105 C210 103 209 95 214 91 Z" fill="#f5a078" stroke="none"/>`,
  `<path d="M180 63 Q171 48 178 38 Q190 44 194 57 Z M202 57 Q204 42 214 39 Q215 50 211 63 Z" fill="#f6c885"/>
   <path d="M169 93 L159 84 L162 101 L153 97 L158 113 L149 111 L155 123" fill="#f6c885"/>`,
  `<ellipse cx="198" cy="79" rx="6" ry="7" fill="#fff5df" stroke="none"/>
   <ellipse cx="199" cy="80" rx="2.5" ry="4" fill="#321b21" stroke="none"/>
   <circle cx="200" cy="78" r="1" fill="#fff" stroke="none"/>
   <circle cx="225" cy="95" r="1.6" fill="#733630" stroke="none"/>
   <path d="M218 102 Q224 105 228 100" fill="none" stroke="#733630" stroke-width="2"/>
   <circle cx="207" cy="92" r="4" fill="#f28375" stroke="none" opacity=".7"/>`,
  `<path d="M237 100 C246 92 250 83 247 75 C259 82 261 92 256 99 C266 96 271 90 271 84 C281 96 275 109 261 111 C250 113 243 108 237 105 Z" fill="#f47837"/>
   <path d="M242 103 Q253 95 253 91 Q260 101 250 107 Z" fill="#ffe080" stroke="none"/>`,
];

if (PARTS.length !== MASCOT_PARTS) throw new Error('Dragon parts must match the streak length');

export function createDragon(container) {
  return createMascot(container, {
    partsCount: MASCOT_PARTS,
    emoji: '🔥',
    sparkles: ['🔥', '✨', '⭐'],
    markup: `
    <div class="mascot-stage">
      <svg class="mascot dragon" viewBox="0 0 300 200" role="img" aria-label="Drake">
        <defs>
          <linearGradient id="dragon-scales" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#f17858"/><stop offset="1" stop-color="#ba3836"/>
          </linearGradient>
        </defs>
        <circle cx="150" cy="107" r="80" fill="#f28753" opacity=".13"/>
        <ellipse cx="138" cy="187" rx="91" ry="6" fill="#4a1f22" opacity=".2"/>
        ${PARTS.map((markup, i) => `<g class="part" data-part="${i + 1}" stroke="#693333" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${markup}</g>`).join('')}
      </svg>
    </div>
    <p class="mascot-caption" role="status"></p>`,
  });
}
