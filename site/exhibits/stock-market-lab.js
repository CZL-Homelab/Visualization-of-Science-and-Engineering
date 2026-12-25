(function candlesticks({box, cylinder, tube, colors}) {
  // Simulated OHLC and volume. Time runs along X, prices share a vertical
  // scale. Separate the volume row in depth to keep it clear of the wicks.
  const rows = [
    [ 6,11, 4, 9,6], [ 9,12, 6, 7,3], [ 7,10, 5, 6,4], [ 6,14, 5,12,8],
    [12,16,10,14,5], [14,15, 8,10,7], [10,13, 9,12,3], [12,20,11,18,9],
    [18,21,15,16,6], [16,23,14,21,7], [21,24,18,20,3], [20,22,13,15,8]
  ];
  const {dark,ink,steel,silver,gold,teal} = colors;
  const x = i => (i-(rows.length-1)/2)*.46;
  const y = price => price*.146;
  const width = rows.length*.46+.28;
  box([0,-.112,0],[width,.18,1.62],dark);
  box([0,-.011,0],[width+.014,.04,1.64],steel);
  box([0,.022,0],[width,.044,1.62],ink);
  box([0,-.11,.812],[width-.25,.025,.012],teal);
  for (let i=0; i<=rows.length; i++) {
    box([x(i-.5),.046,0],[.007,.008,1.5],dark);
  }
  for (const z of [-.67,-.18,.66]) box([0,.046,z],[width-.12,.008,.011],dark);
  // Isolated solid candles, with red for up and green for down as in the lab.
  const average = [];
  rows.forEach(([open,high,low,close,volume],i) => {
    const paint = close > open ? '#fa6860' : '#24c396';
    const center = y((open+close)/2), height = y(Math.abs(close-open));
    const pos = [x(i),center,-.38];
    cylinder([x(i),y(low),-.38],[x(i),y(high),-.38],.024,paint,12);
    box(pos,[.255,height,.245],paint);
    box([x(i),center+height/2,-.38],[.255,.012,.245],close > open ? '#ffafa0' : '#97f6cf');
    box([x(i),.05+volume*.061,.325],[.26,volume*.122,.38],paint);
    box([x(i),.06,.725],[.05,.025,.052],silver);
    if (i>=2) average.push([x(i),y((close+rows[i-1][3]+rows[i-2][3])/3),-.09]);
  });
  tube(average,.023,gold,8);
  for (const p of average) cylinder([p[0],p[1],-.12],[p[0],p[1],-.06],.042,gold,12);
  return {yaw:-.48,pitch:.32};
})
