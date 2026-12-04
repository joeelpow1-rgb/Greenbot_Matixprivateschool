const eyewear = {
  'meta-wayfarer-glasses': `<path d="M82 101Q96 96 109 100L112 105 110 114Q107 122 97 121Q84 121 82 115Z" fill="#668296" fill-opacity=".53"/>
    <path d="M152 101Q138 96 125 100L122 105 124 114Q127 122 137 121Q150 121 152 115Z" fill="#668296" fill-opacity=".53"/>
    <path d="M83 101 77 102M151 101 157 102M112 105Q117 101 122 105" fill="none"/>
    <path d="M92 106 100 103M130 106 138 103" fill="none" stroke="#e0eef5" stroke-opacity=".75" stroke-width="1.6"/>
    <circle cx="86" cy="103" r="1.9" fill="#bcd3da" stroke="none"/><circle cx="148" cy="103" r="1.4" fill="#bcd3da" stroke="none"/>`,
  'meta-headliner-glasses': `<path d="M82 103Q87 96 101 99Q113 100 112 109Q111 122 98 122Q83 122 82 112Z" fill="#d99f56" fill-opacity=".37"/>
    <path d="M152 103Q147 96 133 99Q121 100 122 109Q123 122 136 122Q151 122 152 112Z" fill="#d99f56" fill-opacity=".37"/>
    <path d="M83 103 77 102M151 103 157 102M112 106Q117 102 122 106" fill="none"/>
    <path d="M87 101 92 100M103 100 108 102M127 102 132 100M142 100 147 102" stroke="#a76847" stroke-width="2"/>
    <circle cx="86" cy="105" r="1.8" fill="#f0d5ad" stroke="none"/><circle cx="148" cy="105" r="1.35" fill="#f0d5ad" stroke="none"/>`,
};

const coats = {
  'city-trench-coat': ['#c6945e', '#e7bf82', '#77543d', '<path d="M87 187 100 185M134 185 147 187" fill="none"/><circle cx="102" cy="177" r="1.4"/><circle cx="102" cy="197" r="1.4"/>'],
  'forest-raincoat': ['#397c68', '#87bc8f', '#245448', '<path d="M71 180 82 186M152 186 163 180M87 189 99 186M135 186 147 189" fill="none" stroke="#d4eab3" stroke-width="2.2"/><path d="M104 177 106 201M130 177 128 201" fill="none" stroke="#c5cdd0"/>'],
};

const capes = {
  'superman-cape': ['#c53643', '#8d253a', '#f4be58', '#6e2235'],
  'midnight-cape': ['#45446d', '#2d304e', '#b5c8e9', '#30314e'],
};

export function drawGlasses(id) {
  if (!eyewear[id]) return '';
  return `<g stroke="${id === 'meta-wayfarer-glasses' ? '#252e39' : '#593827'}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${eyewear[id]}</g>`;
}

export function drawCoat(id) {
  if (!coats[id]) return '';
  const [fabric, lapel, seam, detail] = coats[id];
  return `<g stroke="${seam}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M96 149 79 155Q72 161 66 178L81 190 88 182 84 205Q93 210 106 208L108 177ZM138 149 155 155Q162 161 168 178L153 190 146 182 150 205Q141 210 128 208L126 177Z" fill="${fabric}"/>
    <path d="M96 149 107 148 108 177 96 166 99 160 90 159ZM138 149 127 148 126 177 138 166 135 160 144 159Z" fill="${lapel}" stroke-width="2"/>
    <g fill="${seam}" stroke-width="1.5">${detail}</g>
  </g>`;
}

export function drawCape(id) {
  if (!capes[id]) return '';
  const [fabric, fold, trim, edge] = capes[id];
  return `<g stroke="${edge}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M86 153Q100 148 117 153Q131 148 146 152Q167 159 174 183Q183 207 206 217Q183 231 160 221Q141 232 113 222Q85 233 48 222Q62 201 66 175Q71 156 86 153Z" fill="${fabric}"/>
    <path d="M87 157Q83 196 67 218Q90 222 106 217Q95 196 106 157ZM133 157Q144 198 159 216Q171 221 190 218Q159 203 145 155Z" fill="${fold}" stroke="none"/>
    <path d="M56 219Q85 226 113 217Q141 227 160 216Q181 225 199 217" stroke="${trim}" stroke-width="1.8" fill="none"/>
  </g>`;
}

export function drawCapeClasps(id) {
  if (!capes[id]) return '';
  const [, , trim, edge] = capes[id];
  return `<g fill="${trim}" stroke="${edge}" stroke-width="1.6">
    <path d="M85 151 90 155 85 160 80 155ZM149 151 154 155 149 160 144 155Z"/>
  </g>`;
}
