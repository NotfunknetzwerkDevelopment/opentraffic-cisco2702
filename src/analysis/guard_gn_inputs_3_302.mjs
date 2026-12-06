import {crc32} from 'node:zlib';
function gn(transport,app=6) {
    const p=Buffer.alloc(44+app);
    p.set([0x11,0,0x0d,1,transport<<4,0x50,0xa5,0x80,0,app+4,1,0]);
    for(let i=12;i<36;i++)p[i]=3*i+7;
    p.writeUInt32BE(0x12345678,36);p.writeUInt16BE(0x1234,40);p.writeUInt16BE(0x5678,42);
    for(let i=0;i<app;i++)p[44+i]=0x80+i;
    return p;
}
function link(g,qos,withFCS) {
    const h=qos?26:24,p=Buffer.alloc(h+8+g.length+(withFCS?4:0));
    p[0]=qos?0x88:8;if(qos)p[24]=7;
    p.set([0xaa,0xaa,3,0,0,0,0x89,0x47],h);p.set(g,h+8);
    if(withFCS)p.writeUInt32LE(crc32(p.subarray(0,-4)),p.length-4);
    return p;
}
export function guardGN(elf,modelMemory,invoke) {
    const direct=elf.symbols.get('nf_gn_shb_decode'),combined=elf.symbols.get('nf_its_g5_shb_decode');
    if(!direct||!combined)throw Error('GN-Symbole fehlen');
    let cases=0,steps=0;
    function check(data,n,format,expected,values={}) {
        const isCombined=format!==null, size=isCombined?96:64;
        const input=0x46000001,out=0x45000000,m=modelMemory(elf,size);
        if(n)m.map('exact-input',input,n,'r',data.subarray(0,n));
        m.writeBytes(out,new Uint8Array(size).fill(0xa5));
        const r=invoke(m,isCombined?combined:direct,isCombined?[format,input,n,out]:[input,n,out]);
        if((r.result===0)!==expected)throw Error('GN-Guardstatus abweichend: '+JSON.stringify({n,format,r}));
        if(!expected&&m.readBytes(out,size).some(v=>v!==0xa5))throw Error('Fehlerausgabe veraendert');
        if(expected)for(const [offset,value] of Object.entries(values))
            if(m.read32(out+Number(offset))!==value)throw Error('GN-Guardfeld abweichend: '+offset);
        steps+=r.instruction_steps;cases++;
    }
    for(const t of [1,2]) {
        const g=gn(t);
        for(let n=0;n<=g.length;n++)check(g,n,null,n===g.length,
            {4:3000,28:12,32:0x12345678,40:10,44:0x1234,48:t===1?0x5678:0,52:t===2?0x5678:0,60:6});
        for(const qos of [false,true])for(const fcs of [false,true]) {
            const p=link(g,qos,fcs),format=fcs?1:2;
            for(let n=0;n<=p.length;n++)check(p,n,format,n===p.length,
                {12:qos?34:32,16:g.length,28:fcs?1:0,36:3000,64:0x12345678,76:0x1234,92:6});
        }
        for(const field of [0,4,5,7,8,9,10,11]) {
            const bad=Buffer.from(g);bad[field]^=1;
            check(bad,bad.length,null,false);
            const p=link(bad,false,true);check(p,p.length,1,false);
        }
        const secured=Buffer.from(g);secured[0]=0x12;
        check(secured,4,null,false);check(secured,secured.length,null,false);
        for(const lifetime of [0,1,2,3,4,255]) {
            const p=Buffer.from(g);p[2]=lifetime;
            check(p,p.length,null,true,{4:(lifetime>>>2)*[50,1000,10000,100000][lifetime&3]});
        }
        const empty=gn(t,0);check(empty,empty.length,null,true,{60:0});
    }
    const largest=Buffer.alloc(65576);gn(2,0).copy(largest);largest.writeUInt16BE(65535,8);
    for(const n of [65574,65575,65576])check(largest,n,null,n===65575,{40:65535,60:65531});
    return {cases,instruction_steps:steps,exact_input_extents:true,exact_output_extents:true,
        zero_length_input_unmapped:true,out_of_bounds_accesses:0,misaligned_accesses:0,
        direct_and_complete_link_chain:true,largest_GN_bytes:65575};
}
