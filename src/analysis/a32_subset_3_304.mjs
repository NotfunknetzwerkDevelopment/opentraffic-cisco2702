/* Enges eigenes A32-Teilmodell fuer gebundene Offline-Fragmente.
 * Keine IRQ-, Cache-, MMU-, DMA-, MMIO-, Thumb- oder Timingsemantik.
 * Nicht unterstuetzte Formen brechen ab; PC-Operanden sind PC+8,
 * BL/BLX speichern PC+4. Speicher ist getrennt und explizit gemappt.
 */
import {Memory} from './ppc32_integer_model.mjs';
export class A32Memory extends Memory {
    fetch32(a) {const [r,o]=this.locate(a,4,'x');return r.view.getUint32(o,true);}
    read16(a) {const [r,o]=this.locate(a,2,'r');return r.view.getUint16(o,true);}
    read32(a) {const [r,o]=this.locate(a,4,'r');return r.view.getUint32(o,true);}
    write16(a,v) {const [r,o]=this.locate(a,2,'w');r.view.setUint16(o,v,true);this.changed(a,2);}
    write32(a,v) {const [r,o]=this.locate(a,4,'w');r.view.setUint32(o,v,true);this.changed(a,4);}
}
const ror=(v,n)=>n?((v>>>n)|(v<<(32-n)))>>>0:v>>>0;
export class A32Subset {
    constructor(memory) {
        this.memory=memory;this.r=new Uint32Array(16);this.pc=0;this.steps=0;
        this.N=false;this.Z=false;this.C=false;this.V=false;this.trace=[];
    }
    condition(c) {
        switch(c) {
            case 0:return this.Z;case 1:return !this.Z;case 2:return this.C;case 3:return !this.C;
            case 4:return this.N;case 5:return !this.N;case 6:return this.V;case 7:return !this.V;
            case 8:return this.C&&!this.Z;case 9:return !this.C||this.Z;case 10:return this.N===this.V;
            case 11:return this.N!==this.V;case 12:return !this.Z&&this.N===this.V;
            case 13:return this.Z||this.N!==this.V;case 14:return true;
            default:throw Error('A32 unconditional extension nicht unterstuetzt');
        }
    }
    reg(n) {return n===15?(this.pc+8)>>>0:this.r[n];}
    nz(value) {this.N=!!(value&0x80000000);this.Z=value===0;}
    operand(w) {
        if(w&0x02000000) {
            const shift=((w>>>8)&15)*2,value=ror(w&255,shift);
            return {value,carry:shift?!!(value&0x80000000):this.C};
        }
        if(w&0x10||(w&0x60))throw Error('Nur unmittelbarer LSL-Registeroperand unterstuetzt');
        const value=this.reg(w&15),shift=(w>>>7)&31;
        return {value:(value<<shift)>>>0,carry:shift?!!((value>>>(32-shift))&1):this.C};
    }
    branch(value) {if(value&3)throw Error('Thumb/ungerades Sprungziel nicht unterstuetzt');return value>>>0;}
    step() {
        const pc=this.pc,w=this.memory.fetch32(pc),cond=w>>>28;
        this.memory.currentPC=pc;
        if(!this.condition(cond)){this.trace.push({PC:pc,word:w,executed:false});this.pc=(pc+4)>>>0;this.steps++;return;}
        const rd=(w>>>12)&15,rn=(w>>>16)&15;let next=(pc+4)>>>0;
        if((w&0x0ffffff0)===0x012fff10||(w&0x0ffffff0)===0x012fff30) {
            const target=this.reg(w&15);if(w&0x20)this.r[14]=next;next=this.branch(target);
        } else if((w&0x0e000000)===0x0a000000) {
            if(w&0x01000000)this.r[14]=next;next=this.branch((pc+8+((w<<8)>>6))>>>0);
        } else if((w&0x0ff00000)===0x03000000||(w&0x0ff00000)===0x03400000) {
            if(rd===15)throw Error('MOVW/T auf PC');
            const imm=((w>>>4)&0xf000)|(w&0xfff);
            this.r[rd]=w&0x00400000?((this.r[rd]&65535)|(imm<<16))>>>0:imm;
        } else if((w&0x0fff03f0)===0x06ef0070||(w&0x0fff03f0)===0x06ff0070) {
            if(rd===15||(w&15)===15)throw Error('UXT auf/von PC');
            const value=ror(this.reg(w&15),((w>>>10)&3)*8);
            this.r[rd]=value&((w&0x00100000)?0xffff:0xff);
        } else if((w&0x0e000000)===0x08000000) {
            const load=!!(w&0x00100000),list=w&65535;
            if(rn!==13||!(w&0x00200000)||(w&0x00400000)||(list&0x2000)||!list||
                (w&0x01800000)!==(load?0x00800000:0x01000000)||(!load&&(list&0x8000)))
                throw Error('Nur PUSH/POP auf SP unterstuetzt');
            const regs=Array.from({length:16},(_,i)=>i).filter(i=>list&(1<<i));
            const base=this.r[13],start=load?base:(base-4*regs.length)>>>0;
            for(let i=0;i<regs.length;i++) {
                const reg=regs[i],address=(start+4*i)>>>0;
                if(load){const value=this.memory.read32(address);if(reg===15)next=this.branch(value);else this.r[reg]=value;}
                else this.memory.write32(address,this.r[reg]);
            }
            this.r[13]=load?(base+4*regs.length)>>>0:start;
        } else if((w&0x0c000000)===0x04000000) {
            if(!(w&0x01000000)||rd===15||
                ((w&0x00200000)&&(rn===15||rn===rd))||
                ((w&0x02000000)&&(w&15)===15))throw Error('A32 Load/Store-Form');
            const offset=w&0x02000000?this.operand(w&~0x02000000).value:w&0xfff;
            const address=(this.reg(rn)+(w&0x00800000?1:-1)*offset)>>>0;
            const byte=!!(w&0x00400000),load=!!(w&0x00100000);
            if(load)this.r[rd]=byte?this.memory.read8(address):this.memory.read32(address);
            else if(byte)this.memory.write8(address,this.r[rd]);else this.memory.write32(address,this.r[rd]);
            if(w&0x00200000)this.r[rn]=address;
        } else if((w&0x0e0000f0)===0x000000b0) {
            if(!(w&0x00400000)||!(w&0x01000000)||(w&0x00200000)||rd===15)throw Error('A32 Halfword-Form');
            const offset=((w>>>4)&0xf0)|(w&15),address=(this.reg(rn)+(w&0x00800000?offset:-offset))>>>0;
            if(w&0x00100000)this.r[rd]=this.memory.read16(address);else this.memory.write16(address,this.r[rd]);
        } else if((w&0x0c000000)===0&&((w&0x02000000)||(w&0x90)!==0x90)) {
            const op=(w>>>21)&15,set=!!(w&0x00100000),a=this.reg(rn),b=this.operand(w);
            const test=op===8||op===10;if(test&&!set)throw Error('Ungueltige Testform');
            if(!test&&rd===15)throw Error('Datenverarbeitungsstore auf PC');
            let result,carry=b.carry,overflow=this.V;
            switch(op) {
                case 0:case 8:result=(a&b.value)>>>0;break;
                case 1:result=(a^b.value)>>>0;break;
                case 2:case 10:result=(a-b.value)>>>0;carry=a>=b.value;overflow=!!((a^b.value)&(a^result)&0x80000000);break;
                case 4:result=(a+b.value)>>>0;carry=a+b.value>0xffffffff;overflow=!!(~(a^b.value)&(a^result)&0x80000000);break;
                case 12:result=(a|b.value)>>>0;break;
                case 13:result=b.value;break;
                case 14:result=(a&~b.value)>>>0;break;
                default:throw Error('Nicht unterstuetzter Datenopcode');
            }
            if(!test)this.r[rd]=result;
            if(set){this.nz(result);this.C=carry;this.V=overflow;}
        } else throw Error('Nicht unterstuetzte A32-Instruktion '+w.toString(16));
        this.trace.push({PC:pc,word:w,executed:true});this.pc=next;this.steps++;
    }
}
