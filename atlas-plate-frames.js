/* WGS84 to the native viewBox of each plate. Chen uses its own crop index. */
(() => {
  'use strict';
  // Coordinates are in the SVG's logical viewBox after translating its origin to (0,0).
  function otherFrame(file) {
    const key = file.split('/').pop();
    const rad = Math.PI/180, e = .08181919084262149;
    // Three Kingdoms 262, original Albers equal-area projection from render_map.py.
    if (key === 'three-kingdoms-262.svg') {
      return {width:4400,height:4700,clip:[150,280,4250,4320],project:([lon,lat]) => {
        const n=.5771090015118574, s=Math.sin(lat*rad), theta=(lon-105)*rad*n;
        const q=(1-e*e)*(s/(1-e*e*s*s)+Math.atanh(e*s)/e);
        const r=14699.625517361956*Math.sqrt(1.307291852677051-n*q);
        return [1443.7298696891394+r*Math.sin(theta),-10233.5616675455+r*Math.cos(theta)];
      }};
    }
    // Jin 289/308 render.py, original map_data.extent and plot.
    if (key === 'map-289.svg' || key === 'map-308.svg') {
      const west = 92.76949194836817, north = 43.37633897890462, k = 5720/(128.42883145915184-west);
      return {width:6000, height:key==='map-289.svg'?5850:6320, clip:[140,320,5860,320+(north-15.25765489858437)*k],
        project:([x,y]) => [140+(x-west)*k,320+(north-y)*k]};
    }
    // build-cloud-maps.py Sheet and Liang render_atlas.py terrain_xy.
    const sheets = {
      'western-jin-304-seats.svg':[2400,1726,70,126,46.3,80,158,1612],
      'snapshot-555-chgis.svg':[2400,2406,96,126,42,80,158,2292],
      'map-505.svg':[6000,5300,96.5,123,35.35,150,330,4711.2914],
      'map-530.svg':[6000,5300,96.5,123,35.35,150,330,4711.2914]
    };
    if (sheets[key]) {
      const [width,height,west,east,north,left,top,bottom] = sheets[key];
      const k = (width-2*left)/(east-west), merc = lat => Math.log(Math.tan(Math.PI/4+lat*rad/2))/rad;
      return {width,height,clip:[left,top,width-left,bottom],
        project:([x,y]) => [left+(x-west)*k,top+(merc(north)-merc(y))*k]};
    }
    // WGS84 Albers 25°/47°, origin 105°E, 0°N. Pixel affines from 281 fief-map-layout,
    // 351 render_revision_maps.py and 497 render_map.py (bounds of territory_497).
    const albers = {
      'map-281.svg':[6000,4700,[0,0,4400,4700],1/763.5470559339058,1122929.2250839062/763.5470559339058,4944983.619176681/763.5470559339058],
      'map-351.svg':[3600,2900,[80,150,2880,2630],.000934502940765145,1100.138845690838,4116.5320324159475],
      'map-351-yangxu.svg':[4000,3000,[80,150,3920,2670],.005082573665325862,-4914.776481609413,19278.6154542383],
      'map-351-northwest.svg':[4000,3000,[80,150,3920,2670],.005067607485623653,-3461.6202745330784,19492.431605393605],
      'qi-wei-497.svg':[6000,6600,[160,340,5840,6130],.0019496031491875706,2475.5016570835464,9703.74481257827]
    };
    albers['map-351-qiao.svg'] = albers['map-351.svg'];
    if (albers[key]) {
      const [width,height,clip,k,ox,oy] = albers[key];
      return {width,height,clip,project:([lon,lat]) => {
        const s = Math.sin(lat*rad), n = .5771090015118578, a = n*(lon-105)*rad;
        const q = (1-e*e)*(s/(1-e*e*s*s)+Math.atanh(e*s)/e);
        const r = 11051875.786534494*Math.sqrt(1.3072918526770514-n*q);
        return [ox+k*r*Math.sin(a),oy-k*(12636368.215248222-r*Math.cos(a))];
      }};
    }
    // Original geo_model.py printed_conic_radial_degree_2, plus 150 for the negative SVG origin.
    const conics = {
      'eastern-jin-382.svg':[2912,[37,187,2872,2155],.530563346017647,1.6932922396879737,.06181009554895827,1425.9768889994048,-10151.97873011983,6600.427553381548,25.29158166772504,19.836011014333963,-6573.301053856081],
      'liu-song-464.svg':[2909,[38,188,2868,2150],.5456693110283042,1.6547073173573459,.028231938944767474,1454.1188593284817,-8093.815369378791,5616.446391745593,223.44841121594175,214.56436681521615,-5627.994041816742]
    };
    if (conics[key]) {
      const [width,clip,n,r0,c,x0,y0,ax,ay,bx,by] = conics[key];
      return {width,height:2240,clip,project:([lon,lat]) => {
        const t=(lat-26)*rad, a=n*(lon-108)*rad, r=r0-t+c*t*t;
        const u=r*Math.sin(a), v=-r*Math.cos(a);
        return [x0+ax*u+bx*v,150+y0+ay*u+by*v];
      }};
    }
    // build_304.py render_map. WGS84 LCC 25°/47°, scale from the 281 reference bounds.
    if (key === 'western-jin-304-chgis.png') {
      return {width:9600,height:8256,clip:[437.6042,743.04,9306.3958,7801.92],project:([lon,lat]) => {
        const p=lat*rad, n=.5915298988198024, a=n*(lon-105)*rad;
        const r=23485.225186916836*(Math.tan(Math.PI/4-p/2)*Math.exp(e*Math.atanh(e*Math.sin(p))))**n;
        return [6002.81811810358+r*Math.sin(a),-12260.80301986861+r*Math.cos(a)];
      }};
    }
    // Inkscape CHGIS plates. Geographic extents from original-overall / original-six.
    // Pixel limits estimated from the PNG graticules and corresponding county symbols.
    if (key === 'liang-534-chgis.png' || key === 'liang-555-max-chgis.png') {
      const [width,height,west,east,south,north,left,top,right,bottom] = key === 'liang-534-chgis.png'
        ? [4800,4128,96,126,17.5,42,665.16,392.25,4307.65,3818.35]
        : [3960,4290,106.8,123.3,17.5,33.15,327.14,364.66,3830.87,4041.21];
      return {width,height,registrationNote:'依圖上經緯網配準',clip:[left,top,right,bottom],project:([lon,lat]) =>
        [left+(lon-west)*(right-left)/(east-west),top+(north-lat)*(bottom-top)/(north-south)]};
    }
    // southern-qi-shp-overview build_overview.py axes, WGS84 LCC 20°/35°, 110°E.
    if (key === 'southern-qi-497-shp.svg') {
      return {width:1512,height:1008,clip:[117.950508,176.4,993.369492,861.84],project:([lon,lat]) => {
        const p=lat*rad, n=.4631052991280821, a=n*(lon-110)*rad;
        const r=4933.6547395510315*(Math.tan(Math.PI/4-p/2)*Math.exp(e*Math.atanh(e*Math.sin(p))))**n;
        return [565.9819613730558+r*Math.sin(a),-3435.147184836627+r*Math.cos(a)];
      }};
    }
    return null;
  }
  window.AtlasPlateFrames = {frameFor:otherFrame};
})();
