import { MASCOT_PARTS } from './rewards.js';
import { createMascot } from './mascot.js';

const RAINBOW = [
  { radius: 124, color: '#ff83aa' },
  { radius: 115, color: '#ffb46e' },
  { radius: 106, color: '#ffdb69' },
  { radius: 97, color: '#83ddb9' },
  { radius: 88, color: '#87b9f4' },
  { radius: 79, color: '#b59aeb' },
];

const rainbowPaths = () => RAINBOW.map(({ radius, color }) =>
  `<path d="M ${150 - radius} 145 A ${radius} ${radius} 0 0 1 ${150 + radius} 145"
    pathLength="100" stroke="${color}"/>`).join('');

// One entry per streak step; the unicorn is complete at MASCOT_PARTS.
const PARTS = [
  `<path d="M90 119 C73 105 53 110 49 126 C45 140 36 143 28 142 C39 157 55 158 67 148 C62 158 52 163 43 163 C62 174 82 158 96 144 Z" fill="url(#unicorn-mane)"/>
   <path d="M81 125 C66 118 58 124 54 135 M78 134 C67 132 62 144 54 149" fill="none" stroke="#fff" opacity=".65"/>`,
  `<path d="M100 145 L99 174 Q99 182 106 182 L117 182 Q121 182 120 175 L122 150 M139 149 L140 174 Q140 182 147 182 L157 182 Q161 182 159 174 L162 147" fill="#e9e2fa"/>
   <path d="M99 172 H120 L120 179 Q120 183 115 183 H104 Q99 183 99 179 Z M140 172 H159 L159 179 Q159 183 155 183 H145 Q140 183 140 179 Z" fill="#a88ae0"/>`,
  `<path d="M78 129 C78 107 97 98 124 100 C146 102 161 108 176 115 C185 120 184 141 174 151 C163 160 139 162 122 157 C101 163 80 151 78 129 Z" fill="url(#unicorn-coat)"/>
   <path d="M91 119 C100 109 111 108 120 109" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>`,
  `<path d="M109 150 L108 176 Q108 184 116 184 H126 Q131 184 130 177 L132 155 M158 151 L158 176 Q158 184 165 184 H175 Q180 184 179 177 L182 142" fill="url(#unicorn-coat)"/>
   <path d="M108 174 H130 L130 180 Q130 184 125 184 H113 Q108 184 108 180 Z M158 174 H179 L179 180 Q179 184 174 184 H163 Q158 184 158 180 Z" fill="#c19bea"/>`,
  `<path d="M159 120 C169 108 171 94 173 82 L199 82 C196 103 199 116 189 133 C184 141 174 145 164 141 Z" fill="url(#unicorn-coat)"/>`,
  `<path d="M171 78 C170 60 183 51 199 55 C211 58 216 69 216 80 C225 82 231 88 230 96 C229 106 220 110 210 108 L195 104 C181 101 172 92 171 78 Z" fill="url(#unicorn-coat)"/>
   <path d="M210 89 C217 86 228 88 230 95 C229 104 221 108 212 105 C206 103 205 94 210 89 Z" fill="#ffe2ed" stroke="none"/>`,
  `<path d="M176 66 C170 56 171 43 175 39 C182 42 189 50 190 58 Z" fill="#fff"/>
   <path d="M176 56 Q175 49 176 46 Q181 49 183 56 Z" fill="#f6a8c9" stroke="none"/>`,
  `<path d="M177 66 C162 66 158 78 163 88 C153 91 153 103 158 111 C148 114 149 126 158 132 C163 122 172 119 177 109 C181 100 180 89 185 80 Z" fill="url(#unicorn-mane)"/>
   <path d="M166 78 C161 86 170 89 165 98 M163 108 C159 114 163 118 160 123" fill="none" stroke="#fff" opacity=".65"/>
   <path d="M176 64 C182 50 201 49 211 61 C206 61 203 66 199 68 C194 72 186 72 181 69 C179 73 175 76 171 76 C172 71 174 67 176 64 Z" fill="url(#unicorn-mane)"/>`,
  `<path d="M191 58 L201 27 L207 60 Z" fill="#ffda75" stroke="#d4a83b"/>
   <path d="M194 50 L205 54 M197 41 L203 44" fill="none" stroke="#e8aa56" stroke-width="1.8"/>`,
  `<path d="M191 82 Q195 87 199 82" fill="none" stroke="#514375" stroke-width="3"/>
   <path d="M193 85 L191 88 M198 85 L200 88" fill="none" stroke="#514375" stroke-width="1.5"/>
   <ellipse cx="202" cy="92" rx="6" ry="3.5" fill="#f6a6c5" stroke="none" opacity=".7"/>
   <circle cx="222" cy="95" r="1.6" fill="#8b668a" stroke="none"/>
   <path d="M218 101 Q222 103 225 100" fill="none" stroke="#a36c91" stroke-width="1.5"/>`,
];

if (PARTS.length !== MASCOT_PARTS) throw new Error('Unicorn parts must match MASCOT_PARTS');

/** A unicorn that gains one part per correct answer in a row and sparkles away when the streak ends. */
export function createUnicorn(container) {
  return createMascot(container, {
    partsCount: MASCOT_PARTS,
    emoji: '🌈',
    sparkles: ['⭐', '✨', '✨'],
    updateProgress: (svg, shown) => {
      svg.style.setProperty('--rainbow-offset', String(100 - (shown / MASCOT_PARTS) * 100));
    },
    markup: `
    <div class="mascot-stage">
      <svg class="mascot unicorn" viewBox="0 0 300 200" role="img" aria-label="Enhörning med regnbåge">
        <defs>
          <linearGradient id="unicorn-coat" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#fff"/><stop offset="1" stop-color="#eee6ff"/>
          </linearGradient>
          <linearGradient id="unicorn-mane" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#ff9dc9"/><stop offset=".5" stop-color="#c5a1f2"/><stop offset="1" stop-color="#87cfee"/>
          </linearGradient>
        </defs>
        <g class="rainbow-track" fill="none" stroke-width="8" stroke-linecap="round">${rainbowPaths()}</g>
        <g class="rainbow-filled" fill="none" stroke-width="8" stroke-linecap="round">${rainbowPaths()}</g>
        <ellipse cx="135" cy="186" rx="77" ry="6" fill="#b19bd8" opacity=".14"/>
        ${PARTS.map((markup, i) => `<g class="part" data-part="${i + 1}" stroke="#806ca6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${markup}</g>`).join('')}
      </svg>
    </div>
    <p class="mascot-caption" role="status"></p>`,
  });
}
