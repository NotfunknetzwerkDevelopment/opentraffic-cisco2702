#include "notfunk_rx_layout.h"
#include "notfunk_rx_snapshot.h"
#include <stddef.h>
#define BUS_BIAS 0x20000000u
#define FREE_OFFSET 0x317cu

static uint32_t le16(const volatile uint8_t *p){return (uint32_t)p[0]|((uint32_t)p[1]<<8);}
static uint32_t le32(const volatile uint8_t *p){return (uint32_t)p[0]|((uint32_t)p[1]<<8)|((uint32_t)p[2]<<16)|((uint32_t)p[3]<<24);}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m){
 uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
 return n&&m&&(x<=y?y-x<n:x-y<m);
}
int nf_rx_layout_decode(uint32_t profile,const uint8_t *request,
 uint32_t request_bytes,struct nf_rx_layout *out){
 if(!request||!out||request_bytes!=NF_RX_INIT_BYTES)return NF_RX_LAYOUT_ARGUMENT;
 if(profile!=NF_RX_PROFILE_8006)return NF_RX_LAYOUT_PROFILE;
 if(overlap(request,request_bytes,out,sizeof(*out)))return NF_RX_LAYOUT_ALIAS;
 const volatile uint8_t *p=request;
 if(p[0]!=3||p[1]>1||le16(p+2)!=4)return NF_RX_LAYOUT_HEADER;
 uint32_t slots=le16(p+0x16),free_bus=le32(p+0x0c),done_bus=le32(p+0x10);
 if(slots!=NF_RX_LAYOUT_SLOTS)return NF_RX_LAYOUT_COUNT;
 /* Beide exklusiven Enden muessen ohne 32-Bit-Umlauf darstellbar sein. */
 if((free_bus&3u)||(done_bus&3u)||free_bus<BUS_BIAS+FREE_OFFSET||
    free_bus>UINT32_MAX-2u*NF_RX_RING_BYTES)return NF_RX_LAYOUT_ADDRESS;
 if(done_bus!=free_bus+NF_RX_RING_BYTES)return NF_RX_LAYOUT_RELATION;
 struct nf_rx_layout v;
 v.profile=profile;v.wire_status=p[1];v.slots=slots;v.ring_bytes=NF_RX_RING_BYTES;
 v.shared_cpu_base=free_bus-BUS_BIAS-FREE_OFFSET;
 v.free_bus_begin=free_bus;v.free_bus_end_exclusive=done_bus;
 v.done_bus_begin=done_bus;v.done_bus_end_exclusive=done_bus+NF_RX_RING_BYTES;
 v.arm_done_last_inclusive=v.done_bus_end_exclusive-4u;
 v.free_cpu_begin=free_bus-BUS_BIAS;v.done_cpu_begin=done_bus-BUS_BIAS;
 *out=v;return NF_RX_LAYOUT_OK;
}
