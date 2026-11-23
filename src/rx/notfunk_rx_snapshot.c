#include "notfunk_rx_snapshot.h"
#include <stddef.h>
#define BUS_BIAS 0x20000000u

/* Bytebreite auch auf PPC erhalten: Snapshots duerfen ungerade beginnen. */
static uint32_t le32(const volatile uint8_t *p){return (uint32_t)p[0]|((uint32_t)p[1]<<8)|((uint32_t)p[2]<<16)|((uint32_t)p[3]<<24);}
static uint32_t be32(const volatile uint8_t *p){return ((uint32_t)p[0]<<24)|((uint32_t)p[1]<<16)|((uint32_t)p[2]<<8)|p[3];}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m){
 uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
 return n&&m&&(x<=y?y-x<n:x-y<m);
}
static int value(uint32_t token,const struct nf_rx_snapshot *s,struct nf_rx_view *v){
 if(!s||!s->bytes)return NF_RX_ARGUMENT;
 if(s->size>UINT32_MAX-s->cpu_base)return NF_RX_POINTER;
 if(token<BUS_BIAS)return NF_RX_POINTER;
 uint32_t cpu=token-BUS_BIAS;
 if(cpu<s->cpu_base)return NF_RX_POINTER;
 uint32_t offset=cpu-s->cpu_base;
 if(offset>s->size||NF_RX_PREFIX>s->size-offset)return NF_RX_TRUNCATED;
 const volatile uint8_t *p=s->bytes+offset;
 uint32_t marker=be32(p+0x40);
 if(marker==0xececececu||marker==0x0000ececu)return NF_RX_FORMAT;
 uint32_t length=(uint32_t)p[0x60]|((uint32_t)p[0x61]<<8);
 if(length<NF_RX_PREFIX)return NF_RX_LENGTH;
 if(length>s->size-offset)return NF_RX_TRUNCATED;
 v->profile=NF_RX_PROFILE_8006;v->cpu_address=cpu;v->buffer_offset=offset;
 v->wire_length=length;v->payload_offset=offset+NF_RX_PREFIX;
 v->payload_length=length-NF_RX_PREFIX;v->marker_be=marker;
 return NF_RX_OK;
}
int nf_rx_snapshot_parse(uint32_t profile,const uint8_t before[4],const uint8_t after[4],
 const struct nf_rx_snapshot *s,struct nf_rx_view *out){
 if(!before||!after||!out)return NF_RX_ARGUMENT;
 if(profile!=NF_RX_PROFILE_8006)return NF_RX_PROFILE;
 if(overlap(out,sizeof(*out),before,4)||overlap(out,sizeof(*out),after,4))return NF_RX_ALIAS;
 uint32_t first=le32(before),last=le32(after);
 if(first!=last)return NF_RX_UNSTABLE;
 if(!first)return NF_RX_EMPTY;
 struct nf_rx_view tmp;int result=value(first,s,&tmp);
 if(result)return result;
 if(overlap(out,sizeof(*out),s->bytes,s->size)||overlap(out,sizeof(*out),s,sizeof(*s)))return NF_RX_ALIAS;
 *out=tmp;return NF_RX_OK;
}
static int same(const struct nf_rx_view *a,const struct nf_rx_view *b){
 return a->profile==b->profile&&a->cpu_address==b->cpu_address&&a->buffer_offset==b->buffer_offset&&
 a->wire_length==b->wire_length&&a->payload_offset==b->payload_offset&&
 a->payload_length==b->payload_length&&a->marker_be==b->marker_be;
}
int nf_rx_snapshot_copy_prefix(const struct nf_rx_view *v,const struct nf_rx_snapshot *s,
 uint8_t *dst,uint32_t capacity,uint32_t *copied){
 if(!v||!s||!s->bytes||!copied)return NF_RX_ARGUMENT;
 if(v->profile!=NF_RX_PROFILE_8006||v->cpu_address>UINT32_MAX-BUS_BIAS)return NF_RX_VIEW;
 struct nf_rx_view check;int result=value(v->cpu_address+BUS_BIAS,s,&check);
 if(result)return result;
 if(!same(v,&check))return NF_RX_VIEW;
 uint32_t n=v->payload_length<capacity?v->payload_length:capacity;
 if(n&&!dst)return NF_RX_ARGUMENT;
 if(overlap(copied,4,s->bytes,s->size)||overlap(copied,4,v,sizeof(*v))||overlap(copied,4,s,sizeof(*s))||
    overlap(dst,n,s->bytes,s->size)||overlap(dst,n,v,sizeof(*v))||overlap(dst,n,s,sizeof(*s))||overlap(dst,n,copied,4))return NF_RX_ALIAS;
 for(uint32_t i=0;i<n;i++)dst[i]=s->bytes[v->payload_offset+i];
 *copied=n;return NF_RX_OK;
}
int nf_rx_ring_next(uint32_t current,uint32_t begin,uint32_t end,uint32_t *next){
 if(!next)return NF_RX_ARGUMENT;
 if((begin&3u)||end<=begin||end-begin!=NF_RX_RING_BYTES||current<begin||current>=end||((current-begin)&3u))return NF_RX_RING;
 *next=end-current==4u?begin:current+4u;return NF_RX_OK;
}
