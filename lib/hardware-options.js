export const cpu={Intel:["Core i3","Core i5","Core i7","Core i9","Core Ultra 5","Core Ultra 7","Core Ultra 9","Core i3-10100F","Core i3-12100F","Core i5-10400F","Core i5-11400F","Core i5-12400F","Core i5-13400F","Core i5-14400F","Core i5-13600K","Core i7-12700K","Core i7-13700K","Core i7-14700K","Core i9-12900K","Core i9-13900K","Core i9-14900K","Pentium","Celeron"],AMD:["Ryzen 3","Ryzen 5","Ryzen 7","Ryzen 9","Ryzen 5 2600","Ryzen 5 3600","Ryzen 5 4500","Ryzen 5 5500","Ryzen 5 5600","Ryzen 5 5600X","Ryzen 5 7600","Ryzen 5 9600X","Ryzen 7 5700X","Ryzen 7 5800X3D","Ryzen 7 7700","Ryzen 7 7800X3D","Ryzen 7 9800X3D","Ryzen 9 5900X","Ryzen 9 7900X","Athlon","Threadripper"]};
export const gpu={NVIDIA:["GeForce GTX","GeForce RTX 20","GeForce RTX 30","GeForce RTX 40","GeForce RTX 50","GTX 1050 Ti","GTX 1060","GTX 1650","GTX 1660 SUPER","RTX 2060","RTX 2070","RTX 2080","RTX 3050","RTX 3060","RTX 3060 Ti","RTX 3070","RTX 3080","RTX 4060","RTX 4060 Ti","RTX 4070","RTX 4070 SUPER","RTX 4080","RTX 4090","RTX 5060","RTX 5070","RTX 5080"],AMD:["Radeon RX 5000","Radeon RX 6000","Radeon RX 7000","Radeon RX 9000","RX 570","RX 580","RX 5500 XT","RX 5600 XT","RX 5700 XT","RX 6600","RX 6650 XT","RX 6700 XT","RX 6800","RX 7600","RX 7700 XT","RX 7800 XT","RX 7900 XT","RX 9060 XT","RX 9070 XT","Radeon Vega"],Intel:["Arc A","Arc B","Arc A380","Arc A750","Arc A770","Arc B570","Arc B580","Intel UHD","Iris Xe"]};
// Only ask for inputs that affect the personalized plan or OS/energy safety.
export const fields=[
 ["cpuModel","Procesador",[]],
 ["gpuModel","Tarjeta gráfica",[]],
 ["ramSize","Memoria RAM",["4 GB","8 GB","12 GB","16 GB","24 GB","32 GB","48 GB","64 GB","96 GB","128 GB"]],
 ["device","Tipo de equipo",["PC de escritorio","Notebook"]],
 ["os","Sistema operativo",["Windows","macOS","Linux"]]
];
