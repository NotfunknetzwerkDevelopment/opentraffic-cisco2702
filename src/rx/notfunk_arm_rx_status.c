#include "notfunk_arm_rx_status.h"

static int span(const void *p, uint32_t n) {
    return (uintptr_t)n <= UINTPTR_MAX - (uintptr_t)p;
}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y ? y-x<n : x-y<m);
}
/* Volatile Bytezugriffe verhindern zusammengefasste unaligned Wordloads. */
static uint32_t le32(const volatile uint8_t *p) {
    return (uint32_t)p[0] | ((uint32_t)p[1]<<8) |
           ((uint32_t)p[2]<<16) | ((uint32_t)p[3]<<24);
}
static uint32_t le16(const volatile uint8_t *p) {
    return (uint32_t)p[0] | ((uint32_t)p[1]<<8);
}
int nf_arm_rx_status_decode(const struct nf_arm_rx_status_input *in,
                           struct nf_arm_rx_status_view *out,
                           uint32_t out_capacity) {
    if(!in || !out)return NF_ARM_RX_STATUS_ARGUMENT;
    if(!span(in,sizeof(*in)) || !span(out,out_capacity))return NF_ARM_RX_STATUS_RANGE;
    if((uintptr_t)in % _Alignof(struct nf_arm_rx_status_input) ||
       (uintptr_t)out % _Alignof(struct nf_arm_rx_status_view))
        return NF_ARM_RX_STATUS_ALIGNMENT;
    if(overlap(in,sizeof(*in),out,out_capacity))return NF_ARM_RX_STATUS_ALIAS;
    const volatile struct nf_arm_rx_status_input *p=in;
    const uint8_t *slot=p->slot;
    uint32_t sc=p->slot_capacity,sb=p->slot_bytes;
    if(!slot)return NF_ARM_RX_STATUS_ARGUMENT;
    if(!span(slot,sc))return NF_ARM_RX_STATUS_RANGE;
    if(overlap(in,sizeof(*in),slot,sc) || overlap(out,out_capacity,slot,sc))
        return NF_ARM_RX_STATUS_ALIAS;
    if(!sc || sc>NF_ARM_RX_STATUS_MAX_CAPACITY ||
       out_capacity>NF_ARM_RX_STATUS_MAX_CAPACITY)return NF_ARM_RX_STATUS_BUDGET;
    if(sb>sc || sb<4u)return NF_ARM_RX_STATUS_SIZE;
    if(out_capacity<sizeof(*out))return NF_ARM_RX_STATUS_CAPACITY;

    uint32_t status=le32(slot);
    if(!(status&NF_ARM_RX_STATUS_READY_MASK))return NF_ARM_RX_STATUS_NOT_READY;
    if(sb<8u)return NF_ARM_RX_STATUS_SIZE;
    const uint8_t *copy=p->frame_copy;
    uint32_t fc=p->frame_capacity,fb=p->frame_bytes,base=p->arm_copy_base;
    if(fc && !copy)return NF_ARM_RX_STATUS_ARGUMENT;
    if(!span(copy,fc))return NF_ARM_RX_STATUS_RANGE;
    if(overlap(in,sizeof(*in),copy,fc) || overlap(out,out_capacity,copy,fc) ||
       overlap(slot,sc,copy,fc))return NF_ARM_RX_STATUS_ALIAS;
    if(fc>NF_ARM_RX_STATUS_MAX_CAPACITY)return NF_ARM_RX_STATUS_BUDGET;
    if(fb>fc)return NF_ARM_RX_STATUS_SIZE;
    if(fb && fb-1u>UINT32_MAX-base)return NF_ARM_RX_STATUS_RANGE;
    uint32_t frame=le32(slot+4);
    if(0x61u>UINT32_MAX-frame)return NF_ARM_RX_STATUS_RANGE;
    uint32_t address=frame+0x60u;
    if(address<base)return NF_ARM_RX_STATUS_FRAME_WINDOW;
    uint32_t offset=address-base;
    if(offset>fb || 2u>fb-offset)return NF_ARM_RX_STATUS_FRAME_WINDOW;
    uint32_t length=le16(copy+offset),descriptor=(status>>4)&0xffffu;
    if(length!=descriptor || descriptor>NF_ARM_RX_STATUS_MAX_LENGTH)
        return NF_ARM_RX_STATUS_GUARD_MISMATCH;

    out->status_word=status;out->arm_frame=frame;
    out->descriptor_length=descriptor;out->frame_length=length;
    out->length_copy_offset=offset;
    return NF_ARM_RX_STATUS_FIELDS_MATCH;
}
