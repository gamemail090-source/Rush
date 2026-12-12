import sys
def svg(scale=1.0, bg=True, size=512):
    mon = '''
<defs>
 <radialGradient id="bgg" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#EFE8D6"/><stop offset="1" stop-color="#DCD2BA"/></radialGradient>
 <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4DCC6"/><stop offset="1" stop-color="#CFC5AB"/></linearGradient>
 <radialGradient id="scr" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#23262B"/><stop offset="1" stop-color="#0E0F11"/></radialGradient>
 <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
 <pattern id="scan" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="2" fill="#000" opacity=".2"/></pattern>
 <clipPath id="sc"><rect x="112" y="118" width="288" height="206" rx="22"/></clipPath>
</defs>
<!-- stand -->
<path d="M206 384 h100 l10 30 h-120 z" fill="#C3B898"/>
<rect x="150" y="408" width="212" height="30" rx="10" fill="url(#body)" stroke="#A89B78" stroke-width="5"/>
<!-- body -->
<rect x="74" y="78" width="364" height="314" rx="30" fill="url(#body)" stroke="#A89B78" stroke-width="6"/>
<path d="M104 84 h304" stroke="#F4EEDF" stroke-width="6" stroke-linecap="round" opacity=".9"/>
<!-- bezel -->
<rect x="100" y="106" width="312" height="230" rx="28" fill="#BFB393"/>
<rect x="112" y="118" width="288" height="206" rx="22" fill="url(#scr)"/>
<g clip-path="url(#sc)">
 <g filter="url(#glow)" opacity=".75"><text x="262" y="290" font-family="M" font-size="200" fill="#F2B23A" text-anchor="middle">R</text></g>
 <g fill="#F2B23A" opacity=".5"><rect x="128" y="196" width="46" height="10" rx="2"/><rect x="118" y="222" width="64" height="10" rx="2"/><rect x="132" y="248" width="42" height="10" rx="2"/></g>
 <text x="262" y="290" font-family="M" font-size="200" fill="#F7C25A" text-anchor="middle">R</text>
 <rect x="334" y="270" width="38" height="20" fill="#F7C25A"/>
 <rect x="112" y="118" width="288" height="206" fill="url(#scan)"/>
 <ellipse cx="200" cy="150" rx="120" ry="34" fill="#fff" opacity=".05"/>
</g>
<!-- ministry stripes badge + LED -->
<polygon points="132,350 172,350 170,355 130,355" fill="#FF3B2F"/><polygon points="130,357 170,357 168,362 128,362" fill="#FF7A00"/><polygon points="128,364 168,364 166,369 126,369" fill="#E8B400"/><polygon points="126,371 166,371 164,376 124,376" fill="#22B045"/><polygon points="124,378 164,378 162,383 122,383" fill="#2196E0"/>
<rect x="296" y="358" width="66" height="10" rx="5" fill="#B5A988"/>
<circle cx="392" cy="363" r="9" fill="#2FCB57"/><circle cx="392" cy="363" r="16" fill="#2FCB57" opacity=".18"/>
'''
    s=scale; off=256*(1-s)
    back = '<rect width="512" height="512" fill="url(#bgg)"/>' if bg else ''
    # bg uses gradient defined inside mon defs; put defs first
    defs, rest = mon.split('</defs>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="{size}" height="{size}">{defs}</defs>{back}<g transform="translate({off} {off+10*s}) scale({s})">{rest}</g></svg>'''
