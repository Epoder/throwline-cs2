// Adapted from .FNScence, CSAFAP (CC BY-NC 4.0). See licenses.html and CREDITS.md.
const theraAngles = [{"key":"ct-1","spawn":1,"target":"Dropper","area":"A","pitch":"-52.329060","yaw":"-78.630585","clip":445},{"key":"ct-2","spawn":2,"target":"Dropper","area":"A","pitch":"-41.117939","yaw":"-77.644241","clip":445},{"key":"ct-3","spawn":3,"target":"Dropper","area":"A","pitch":"-33.556583","yaw":"-75.903290","clip":445},{"key":"ct-4","spawn":4,"target":"Dropper","area":"A","pitch":"-36.467384","yaw":"-73.998795","clip":445},{"key":"ct-5","spawn":5,"target":"Dropper","area":"A","pitch":"-38.869518","yaw":"-71.766281","clip":445},{"key":"ct-mid","spawn":null,"target":"Top Mid","area":"Mid","pitch":"-11.796318","yaw":"-91.548508","clip":456},{"key":"ct-b","spawn":null,"target":"B Main","area":"B","pitch":"-17.833069","yaw":"-106.567719","clip":494}];
// Chapter start times from .FNScence's Thera guide. Demos are independent
// references and never supply a release method for a different cfg entry.
const theraChapters={
  CT:{
    A:[[365,'Fire · Wine cellar'],[374,'Flash · Cellar solo'],[384,'Flash · Doors'],[399,'Fire · Dropper'],[408,'HE + smoke · Dropper'],[417,'Flash · Solo doors'],[423,'Smoke · Dropper'],[432,'Flash · Top drop'],[445,'Smoke · Instant Dropper']],
    Mid:[[456,'Smoke · Top Mid']],
    B:[[470,'Flash · Stairs'],[482,'Flash · Main'],[494,'Smoke · CT spawn to Main'],[519,'Smoke · Site to Main']]
  },
  T:{
    A:[[62,'Smoke · T spawn to Piano'],[71,'Smoke · CT'],[81,'Smoke · CT alternate'],[86,'Flash · Site support'],[90,'Fire · Bell'],[93,'Flash · Bells'],[104,'Smoke · Dropper to Piano'],[116,'Fire · Ramp'],[124,'Flash · Solo doors'],[134,'Flash · Doors'],[139,'Smoke · Dropper to Doors lurk'],[144,'Flash · Pop at Doors'],[164,'Smoke · T spawn to Doors lurk'],[178,'Smoke · Doors']],
    Mid:[[189,'Smoke · T spawn to Window'],[211,'Smoke · T spawn to Camera'],[222,'Smoke · B doors'],[227,'Smoke · T mid to Window'],[231,'Smoke · T mid to Camera'],[241,'Smoke · Top Mid']],
    B:[[252,'Smoke · Upper'],[270,'Flash · Solo main'],[291,'Smoke · Ramp'],[301,'Fire · Balcony'],[320,'Smoke · Site coverage'],[342,'Fire · Upper'],[352,'Movement · Runboost to Balcony']]
  }
};
