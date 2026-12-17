/** Lightweight structural/dimension checks before storing uploads. Not a full image decoder. */
export function imageDimensions(data:Buffer,mime:string):{width:number;height:number}|null {
 const size=(width:number,height:number)=>width>0&&height>0&&width<=8192&&height<=8192&&width*height<=32_000_000?{width,height}:null;
 if(mime==='image/png'){
  if(data.length<45||!data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||data.readUInt32BE(8)!==13||data.toString('ascii',12,16)!=='IHDR')return null;
  const dims=size(data.readUInt32BE(16),data.readUInt32BE(20));if(!dims)return null;
  let idat=false;for(let offset=8;offset+12<=data.length;){const n=data.readUInt32BE(offset),end=offset+12+n;if(end>data.length)return null;const name=data.toString('ascii',offset+4,offset+8);if(name==='acTL')return null;if(name==='IDAT')idat=true;if(name==='IEND')return n===0&&end===data.length&&idat?dims:null;offset=end;}
  return null;
 }
 if(mime==='image/jpeg'){
  if(data.length<16||data[0]!==255||data[1]!==216||data[data.length-2]!==255||data[data.length-1]!==217)return null;
  let dims:{width:number;height:number}|null=null;let offset=2;
  while(offset<data.length-2){if(data[offset++]!==255)return null;while(data[offset]===255)offset++;const marker=data[offset++];if(offset+2>data.length)return null;const n=data.readUInt16BE(offset);if(n<2||offset+n>data.length)return null;
   if([0xc0,0xc1,0xc2].includes(marker)){if(n<8)return null;dims=size(data.readUInt16BE(offset+5),data.readUInt16BE(offset+3));if(!dims)return null;}
   if(marker===0xda)return dims;offset+=n;
  }return null;
 }
 if(mime==='image/webp'){
  if(data.length<20||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP'||data.readUInt32LE(4)+8!==data.length)return null;
  let canvas:{width:number;height:number}|null=null,frame:{width:number;height:number}|null=null;
  for(let o=12;o+8<=data.length;){const tag=data.toString('ascii',o,o+4),n=data.readUInt32LE(o+4),p=o+8,end=p+n+(n%2);if(end>data.length)return null;
   if(tag==='ANIM'||tag==='ANMF')return null;
   if(tag==='VP8X'){if(n!==10||data[p]&2)return null;canvas=size(data.readUIntLE(p+4,3)+1,data.readUIntLE(p+7,3)+1);if(!canvas)return null;}
   if(tag==='VP8 '){if(n<10||data[p+3]!==0x9d||data[p+4]!==1||data[p+5]!==0x2a)return null;frame=size(data.readUInt16LE(p+6)&0x3fff,data.readUInt16LE(p+8)&0x3fff);if(!frame)return null;}
   if(tag==='VP8L'){if(n<5||data[p]!==0x2f)return null;const bits=data.readUInt32LE(p+1);frame=size((bits&0x3fff)+1,((bits>>>14)&0x3fff)+1);if(!frame)return null;}
   o=end;if(o===data.length)return frame&&(!canvas||(canvas.width===frame.width&&canvas.height===frame.height))?frame:null;
  }return null;
 }
 return null;
}
