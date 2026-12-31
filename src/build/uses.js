// What every building is for. The use is one of nine kinds; the kit says how its inside is laid out and furnished (sim/layouts.js, sim/rooms.js).
export const USES = { dorm: 'Residence halls', class: 'Classrooms and libraries', lab: 'Labs and hospitals', gym: 'Gyms and sports', union: 'Dining and student centers', arts: 'Theaters and arts', parking: 'Parking', office: 'Offices and small buildings', landmark: 'Landmarks' };

// [use, kit, names]; the first row that fits a name wins. kit null: solid or open to the sky, no rooms
const ROWS = [
  // small places with no name of their own take the name of the building beside them
  ['office', 'store', /^(Building|Pavilion) by |Kiosk|Shadehouse|Garden Pavillion|Modular Units|Plant Growth/],
  ['parking', 'parking', /^Parking/],
  ['landmark', null, /^(Janss Steps|Bruin Plaza|Shapiro Fountain)$/],
  ['landmark', 'theatre', /^Royce Hall$/],
  ['landmark', 'library', /^Powell Library$/],
  ['landmark', 'museum', /^Fowler Museum$/],
  ['landmark', 'union', /^(Kerckhoff Hall|Ackerman Union)$/],
  ['gym', null, /Stadium|Tennis Center|Intramural Field/],
  ['gym', 'gym', /Pauley Pavilion|Wooden|Basketball Center|Football Center|Student Activities Center|Kaufman Hall|Acosta Center|JD Morgan|Recreation Center|Aquatics Center|Locker Rooms/],
  ['union', 'union', /Commons|North Campus Student Center|Faculty Center|Alumni Center|Conference Center|Executive Education/],
  ['dorm', 'dorm', /Resident|Residence|Hitch|Saxon|Delta Terrace|Sproul|Rieber|Hedrick|Dykstra|Centennial|Olympic|Canyon Point|Courtside|Bradley|Guest House/],
  ['class', 'library', /Library/],
  ['arts', 'theatre', /Auditorium|Schoenberg|Melnitz|Macgowan|MacGowan/],
  ['lab', 'lab', /Research Laboratory|Terasaki|Environment/],
  ['lab', 'hospital', /Medical|Medicine|Health|Hospital|Clinical|Neuro|Brain|Eye|Reed|Semel|Gonda|Geffen|Dentistry|Factor|Morton|Terasaki|Wasserman Building/],
  ['lab', 'lab', /Boyer|Life Sciences|Molecular Sciences|Young Hall|Nanosystems|La Kretz|Geology|Engineering|Boelter/],
  ['class', 'class', /Kaplan|Haines|Moore|Bunche|Dodd|Franz|Rolfe|Campbell|Hershey|Knudsen|Math Sciences|Physics|Public Affairs|Perloff|Broad Art|School of Law|Slichter|Kinsey|Pritzker|GSEIS|Entrepreneurs|Gold Hall|Cornell|Rosenfeld|Lab School|Ostin Music|Pure and Applied/],
  ['office', 'office', /Murphy|Ueberroth|Strathmore|Police|Campus Services|Environment|Cogen|Fernald|Krieger/],
];
export function useOf(name) { const r = ROWS.find((r) => r[2].test(name)); return r ? { use: r[0], kit: r[1] } : null; }
