import { lodgeStop } from "./chiPsiWalk.ts";

// Existing Boulder footprints and street-facing arrivals in campus metres.
// Use chapter and council listings for wayfinding. The stops do not establish current tenancy.
export const chapterHouses = [
  { name: "Alpha Epsilon Pi", kind: "fraternity", address: "1012 14th St", id: "way/215705867", x: -340.87, z: 318.17, yaw: -1.8619 },
  { name: "Alpha Sigma Phi", kind: "fraternity", address: "1019 14th St", id: "way/215333059", x: -363.5, z: 306.5, yaw: 1.505 },
  { name: "Chi Psi", kind: "fraternity", address: "1080 14th St", id: "way/215335317", ...lodgeStop },
  { name: "Phi Gamma Delta", kind: "fraternity", address: "1114 12th St", id: 329232018, x: -551.3, z: 115.42, yaw: -1.5708 },
  { name: "Phi Kappa Psi", kind: "fraternity", address: "1131 University Ave", id: -2000947830, x: -607.51, z: -215.76, yaw: -0.0044 },
  { name: "Pi Kappa Alpha", kind: "fraternity", address: "1010 12th St", id: 215702026, x: -550.4, z: 320.3, yaw: -1.5708 },
  { name: "Pi Kappa Phi", kind: "fraternity", address: "1441 Broadway", id: -2000949610, x: -571.41, z: -296.09, yaw: 1.9834 },
  { name: "Sigma Alpha Epsilon", kind: "fraternity", address: "1005 Broadway", id: "way/210256190", x: -173.31, z: 280.99, yaw: 2.7098 },
  { name: "Tau Kappa Epsilon", kind: "fraternity", address: "1127 Broadway", id: "way/200802352", x: -384.74, z: 78.61, yaw: 1.9091 },
  { name: "Theta Xi", kind: "fraternity", address: "1146 12th St", id: 407732596, x: -551.6, z: 55.33, yaw: -1.5708 },
  { name: "Zeta Beta Tau", kind: "fraternity", address: "911 17th St", id: "way/210256199", x: -53.48, z: 512.22, yaw: 1.179 },
  { name: "Alpha Chi Omega", kind: "sorority", address: "1162 12th St", id: -19763555, x: -550.9, z: 23.08, yaw: -1.5708 },
  { name: "Alpha Phi", kind: "sorority", address: "1015 15th St", id: "way/215705007", x: -258.48, z: 319.76, yaw: 1.6319 },
  { name: "Alpha Chi Omega", kind: "sorority", address: "1162 12th St", id: -19763555, x: -550.59, z: 22.38, yaw: -1.5713 },
  { name: "Alpha Phi", kind: "sorority", address: "1015 15th St", id: "way/215705007", x: -264.6, z: 307.58, yaw: 2.108 },
  { name: "Chi Omega", kind: "sorority", address: "1011 16th St", id: "way/210147267", x: -153.68, z: 324.49, yaw: 1.5668 },
  { name: "Delta Delta Delta", kind: "sorority", address: "1025 15th St", id: "way/215705006", x: -257.7, z: 270.6, yaw: 2.75 },
  { name: "Delta Gamma", kind: "sorority", address: "1128 Pennsylvania Ave", id: -2000937920, x: -599.59, z: 7.11, yaw: 3.1394 },
  { name: "Delta Delta Delta", kind: "sorority", address: "1025 15th St", id: "way/215705006", x: -258.42, z: 274.93, yaw: 1.6471 },
  { name: "Delta Gamma", kind: "sorority", address: "1128 Pennsylvania Ave", id: -2000937920, x: -593.35, z: 7, yaw: 3.1416 },
  { name: "Gamma Phi Beta", kind: "sorority", address: "935 16th St", id: "way/215708857", x: -137.06, z: 468.65, yaw: 1.5723 },
  { name: "Kappa Alpha Theta", kind: "sorority", address: "1333 University Ave", id: "way/208751725", x: -356.4, z: -217.1, yaw: 0 },
  { name: "Kappa Kappa Gamma", kind: "sorority", address: "1134 University Ave", id: 215712293, x: -596.97, z: -187.83, yaw: 3.0779 },
  { name: "Pi Beta Phi", kind: "sorority", address: "890 11th St", id: -2000910350, x: -654.6, z: 573.35, yaw: -2.1335 },
  { name: "Kappa Alpha Theta", kind: "sorority", address: "1333 University Ave", id: "way/208751725", x: -366.62, z: -216.55, yaw: -0.1344 },
  { name: "Kappa Kappa Gamma", kind: "sorority", address: "1134 University Ave", id: 215712293, x: -587.8, z: -188.6, yaw: 3.1416 },
  { name: "Pi Beta Phi", kind: "sorority", address: "890 11th St", id: -2000910350, x: -654.45, z: 602.15, yaw: -1.3817 },
] as const;
