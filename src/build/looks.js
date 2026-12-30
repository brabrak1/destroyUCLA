// What an ordinary building looks like, one line each. The shape, height and roof levels are already surveyed;
// this adds what a photo shows. Every field is optional: without a line, styles.js guesses from the name.
//   style   a family in styles.js (windows, bands, brickwork)
//   wall    wall colour in daylight     roof   roof colour     tile   true / false: clay tiles or a flat roof surface
export const LOOKS = {
  'osm/way/422876617': {"style":"parking","wall":"#CDBFA6","roof":"#A9B4B8","tile":false,"note":"Photo of the top deck: buff concrete parapets. Aerial: blue-grey deck. Side openings not seen."},
  'osm/way/422876532': {"style":"plain","wall":"#CDBFA8","roof":"#E4E2DB","tile":false,"note":"No photo found. Aerial: white flat roof; wall colour guessed from the neighbours."},
  'osm/way/422876533': {"style":"plain","wall":"#CDBFA8","roof":"#C6B48F","tile":false,"note":"Service canopy, no photo. Aerial: tan roof; walls guessed."},
  'osm/way/422876672': {"style":"plain","wall":"#C9BCA6","tile":false,"note":"Small, no search. Current look kept; colour matched to Parking 8."},
  'osm/way/422876549': {"style":"plain","wall":"#CDBFA6","roof":"#A79C88","tile":false,"note":"No photo (search showed the Strathmore Building). Aerial: tan flat roof with equipment against Parking 8; walls guessed."},
  'osm/way/1560039651': {"style":"plain","wall":"#D8D4C8","roof":"#C9C9BC","tile":false,"note":"Mapped as an open shelter, no search. Aerial colour only; surveyed height is just 0.5 m."},
  'osm/way/590016847': {"style":"glassy","wall":"#D9D0C1","roof":"#E9EAE5","tile":false,"note":"Photos: pale beige frame around full-height glass to the field, dark brick ground floor, upper floors overhang, centre terrace. Aerial: white roof."},
  'osm/way/422876644': {"style":"collegiate","wall":"#AF7F6C","roof":"#A06E5E","tile":true,"note":"Photos: red-brown brick, cream bands, paired square windows, arched gabled end and arcade. Aerial: clay tile roof."},
  'osm/way/792359253': {"style":"plain","wall":"#CFC6B6","tile":false,"note":"Small kiosk, no search. Current look kept; surveyed roof is dark grey."},
  'osm/way/422876569': {"style":"collegiate","wall":"#B07A66","tile":false,"note":"Photos: orange-red brick, rows of small windows with pale bands, pale striped base, glazed bay at one end. Roof grey as surveyed."},
  'osm/way/422876578': {"style":"blank","wall":"#CDBFA7","note":"Photos: beige concrete, large blank walls, planted ledges. Aerial: dark grey roof; its tiled north strip is not modelled."},
  'osm/way/422876656': {"style":"collegiate","wall":"#B98672","note":"Photos show only its construction and a distant view: some brick seen, exact colour guessed. Aerial: long clay tile roof."},
  'osm/way/1560056342': {"style":"plain","wall":"#D5D3CA","note":"Low strip beside the field, no search. Aerial: white top; walls guessed."},
  'osm/way/422876684': {"style":"collegiate","wall":"#A97766","note":"Photos show only the brick entrance pillars. Aerial: red roof; walls guessed as the same brick."},
  'osm/way/422876709': {"style":"collegiate","wall":"#A97766","note":"Photos show only the brick entrance pillars. Aerial: red roof; walls guessed as the same brick."},
  'osm/way/422876692': {"style":"collegiate","wall":"#A97766","roof":"#9A6C60","tile":true,"note":"Photos show only the brick entrance pillars. Aerial: red roof; walls guessed as the same brick."},
  'osm/way/422876580': {"style":"romanesque","wall":"#BD8B77","note":"Photos: red-brown brick with cream bands, round arches, clay tile roof."},
  'osm/way/422876662': {"style":"romanesque","wall":"#BD8B77","note":"No search. Aerial: dark grey roof beside the pool; walls guessed to match Kaufman Hall."},
  'osm/way/184446757': {"style":"collegiate","wall":"#B5806D","roof":"#A5A296","tile":false,"note":"Photo of the Anderson complex: salmon-red brick with pale bands, square windows, pale grey flat roofs."},
  'osm/way/184488681': {"style":"collegiate","wall":"#B5806D","roof":"#A5A296","tile":false,"note":"Photo of the Anderson complex: salmon-red brick with pale bands, square windows, pale grey flat roofs."},
  'osm/way/422876536': {"style":"collegiate","wall":"#B5806D","roof":"#A5A296","tile":false,"note":"Photo of the Anderson complex: salmon-red brick with pale bands, square windows, pale grey flat roofs."},
  'osm/way/422876698': {"style":"romanesque","wall":"#B98F7C","note":"Small corner pavilion, not parking. Aerial: red roof edge; walls guessed to match the Student Activities Center."},
  'osm/way/422876645': {"style":"romanesque","wall":"#B98F7C","note":"Photos: brick striped with cream stone, tall pillared porch, clay tile roof."},
  'osm/way/422876695': {"style":"romanesque","wall":"#B98F7C","note":"Small corner pavilion. Aerial: red roof edge; walls guessed to match the Student Activities Center."},
  'osm/way/422876522': {"style":"blank","wall":"#DDD6C9","note":"Photos: off-white concrete, mostly blank, open stair tower with pink stripes. Roof grey as surveyed."},
  'osm/way/422876577': {"style":"collegiate","wall":"#AF7A68","note":"Photos: red brick wing with small windows, glass entrance and grey concrete end. Roof grey as surveyed."},
  'osm/way/422876655': {"style":"collegiate","wall":"#A27668","roof":"#DCE0D8","tile":false,"note":"Photos: dark red brick, narrow windows, pale concrete and a glass entrance. Aerial: white roof."},
  'osm/way/422876725': {"style":"plain","wall":"#CFC9BA","note":"Low structure at the field edge, no search. Aerial: pale top; walls guessed."},
};
