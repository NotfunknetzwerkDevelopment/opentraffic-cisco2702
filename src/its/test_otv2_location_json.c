#include "notfunk_otv2_location_json.h"
#include <stddef.h>

static void fill(void *p,uint32_t n,uint8_t x) {
    volatile uint8_t *d=p;for(uint32_t i=0;i<n;i++)d[i]=x;
}
static int all(const void *p,uint32_t n,uint8_t x) {
    const volatile uint8_t *s=p;for(uint32_t i=0;i<n;i++)if(s[i]!=x)return 0;return 1;
}
static void put32(uint8_t *p,uint32_t x) {
    volatile uint8_t *d=p;d[0]=(uint8_t)(x>>24);d[1]=(uint8_t)(x>>16);d[2]=(uint8_t)(x>>8);d[3]=(uint8_t)x;
}
static uint32_t length(const char *s){uint32_t n=0;while(s[n])n++;return n;}
static int equal(const uint8_t *p,const char *s,uint32_t n) {
    const volatile uint8_t *d=p;for(uint32_t i=0;i<n;i++)if(d[i]!=(uint8_t)s[i])return 0;return 1;
}
void nf_otv2_location_json_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_otv2_location_policy);out[1]=_Alignof(struct nf_otv2_location_policy);
    out[2]=offsetof(struct nf_otv2_location_policy,uuid_bytes);
    out[3]=offsetof(struct nf_otv2_location_policy,known_mask);
    out[4]=NF_OTV2_LOCATION_JSON_MAX;out[5]=NF_OTV2_LOCATION_UUID_MAX;
}
int nf_otv2_location_json_selftest(uint32_t *count) {
    uint32_t checks=0;
#define CHECK(x) do{++checks;if(!(x)){*count=checks;return -(int)checks;}}while(0)
    uint8_t input[26];_Alignas(4) uint8_t uuid[129];uint8_t *lpv=input+1;
    struct {uint32_t first;uint8_t data[256];uint32_t last;} box;
    struct {uint32_t first,written,last;} result;
    fill(input,sizeof(input),0xff);fill(uuid,sizeof(uuid),'A');
    uuid[0]='o';uuid[1]='w';uuid[2]='n';uuid[3]=':';uuid[4]='1';
    struct nf_otv2_location_policy p={uuid,5,1700000000u,7,15};
    put32(lpv+12,123456789u);put32(lpv+16,(uint32_t)-987654321);
#define RESET() do{fill(&box,sizeof(box),0xa5);fill(&result,sizeof(result),0xa5);}while(0)
#define CALL(cap) nf_otv2_location_json(lpv,24,&p,box.data,(cap),&result.written)
#define EXPECT(s) do{const char *e=(s);RESET();CHECK(CALL(256)==0);CHECK(result.written==length(e));CHECK(equal(box.data,e,result.written));CHECK(all(box.data+result.written,256-result.written,0xa5));CHECK(box.first==0xa5a5a5a5u&&box.last==0xa5a5a5a5u&&result.first==0xa5a5a5a5u&&result.last==0xa5a5a5a5u);}while(0)
#define REJECT(expr,code) do{RESET();CHECK((expr)==(code));CHECK(all(&box,sizeof(box),0xa5)&&all(&result,sizeof(result),0xa5));}while(0)
    EXPECT("{\"uuid\":\"own:1\",\"lat\":12.3456789,\"lon\":-98.7654321,\"time\":1700000000,\"accuracy\":7}");
    put32(lpv+12,UINT32_MAX);put32(lpv+16,UINT32_MAX);p.unix_seconds=0;p.accuracy_m=0;
    EXPECT("{\"uuid\":\"own:1\",\"lat\":-0.0000001,\"lon\":-0.0000001,\"time\":0,\"accuracy\":0}");
    put32(lpv+12,(uint32_t)-900000000);put32(lpv+16,(uint32_t)-1800000000);p.unix_seconds=UINT32_MAX;p.accuracy_m=INT32_MAX;
    EXPECT("{\"uuid\":\"own:1\",\"lat\":-90.0000000,\"lon\":-180.0000000,\"time\":4294967295,\"accuracy\":2147483647}");
    put32(lpv+12,900000000);put32(lpv+16,1800000000);
    EXPECT("{\"uuid\":\"own:1\",\"lat\":90.0000000,\"lon\":180.0000000,\"time\":4294967295,\"accuracy\":2147483647}");
    fill(lpv,24,0);p.unix_seconds=0;p.accuracy_m=0;
    EXPECT("{\"uuid\":\"own:1\",\"lat\":0.0000000,\"lon\":0.0000000,\"time\":0,\"accuracy\":0}");
    fill(uuid,128,'Z');p.uuid_bytes=128;p.unix_seconds=UINT32_MAX;p.accuracy_m=INT32_MAX;
    put32(lpv+12,(uint32_t)-900000000);put32(lpv+16,(uint32_t)-1800000000);
    RESET();CHECK(CALL(216)==0);CHECK(result.written==216);
    CHECK(equal(box.data,"{\"uuid\":\"",9));CHECK(equal(box.data+9,(const char *)uuid,128));
    CHECK(equal(box.data+137,"\",\"lat\":-90.0000000,\"lon\":-180.0000000,\"time\":4294967295,\"accuracy\":2147483647}",79));
    CHECK(all(box.data+216,40,0xa5)&&box.first==0xa5a5a5a5u&&box.last==0xa5a5a5a5u);
    REJECT(CALL(215),-1610);
    p.uuid_bytes=1;uuid[0]='-';put32(lpv+12,0);put32(lpv+16,0);
    EXPECT("{\"uuid\":\"-\",\"lat\":0.0000000,\"lon\":0.0000000,\"time\":4294967295,\"accuracy\":2147483647}");
    const uint8_t invalid[]={0,9,10,13,32,34,47,92,127,128,255};
    for(uint32_t i=0;i<sizeof(invalid);i++){uuid[0]=invalid[i];REJECT(CALL(256),-1606);}uuid[0]='A';
    p.known_mask=14;REJECT(CALL(256),-1607);p.known_mask=31;REJECT(CALL(256),-1607);p.known_mask=15;
    p.accuracy_m=0x80000000u;REJECT(CALL(256),-1608);p.accuracy_m=0;
    p.uuid_bytes=0;REJECT(CALL(256),-1606);p.uuid_bytes=129;REJECT(CALL(256),-1606);p.uuid_bytes=1;
    put32(lpv+12,(uint32_t)INT32_MIN);REJECT(CALL(256),-1609);put32(lpv+12,0);
    put32(lpv+16,1800000001);REJECT(CALL(256),-1609);put32(lpv+16,0);
    REJECT(nf_otv2_location_json(0,24,&p,box.data,256,&result.written),-1600);
    REJECT(nf_otv2_location_json(lpv,24,0,box.data,256,&result.written),-1600);
    REJECT(nf_otv2_location_json(lpv,24,&p,0,256,&result.written),-1600);
    REJECT(nf_otv2_location_json(lpv,24,&p,box.data,256,0),-1600);
    REJECT(nf_otv2_location_json(lpv,23,&p,box.data,256,&result.written),-1605);
    REJECT(nf_otv2_location_json(lpv,25,&p,box.data,256,&result.written),-1605);
    REJECT(nf_otv2_location_json(lpv,24,&p,box.data,256,(uint32_t *)(box.data+1)),-1602);
    REJECT(nf_otv2_location_json(lpv,24,&p,box.data,256,(uint32_t *)(box.data+252)),-1603);
    REJECT(nf_otv2_location_json(box.data+240,24,&p,box.data,256,&result.written),-1603);
    const uint8_t *saved_uuid=p.uuid;p.uuid=box.data+250;REJECT(CALL(256),-1603);p.uuid=saved_uuid;
    p.uuid=0;REJECT(CALL(256),-1600);p.uuid=saved_uuid;
    CHECK(input[0]==0xff&&input[25]==0xff);
    *count=checks;return 0;
#undef REJECT
#undef EXPECT
#undef CALL
#undef RESET
#undef CHECK
}
