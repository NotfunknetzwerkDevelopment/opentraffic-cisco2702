#include "notfunk_its_g5_otv2_json.h"
#include <stddef.h>
#define BYTE(p,i) (((volatile uint8_t *)(p))[i])
#define CHECK(x) do{++*checks;if(!(x))return (uint32_t)__LINE__;}while(0)
static void fill(void *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)BYTE(p,i)=v;}
static int all(const void *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)if(((const volatile uint8_t *)p)[i]!=v)return 0;return 1;}
static int same(const void *p,const void *q,uint32_t n){for(uint32_t i=0;i<n;i++)if(((const volatile uint8_t *)p)[i]!=((const volatile uint8_t *)q)[i])return 0;return 1;}
static void be32(uint8_t *p,uint32_t v){for(uint32_t i=0;i<4;i++)BYTE(p,i)=(uint8_t)(v>>(24u-8u*i));}
static uint32_t length(const char *p){uint32_t n=0;while(((const volatile uint8_t *)p)[n])n++;return n;}
static const uint8_t own_id[]="own:352";
static const char json_default[]="{\"uuid\":\"own:352\",\"lat\":12.3456789,\"lon\":-98.7654321,\"time\":1700000000,\"accuracy\":7}";
static const char json_negative[]="{\"uuid\":\"own:352\",\"lat\":-0.0000001,\"lon\":-0.0000001,\"time\":0,\"accuracy\":0}";
struct shared_policy_frame {uint8_t prefix[80];struct nf_otv2_location_policy policy;uint8_t tail[48-sizeof(struct nf_otv2_location_policy)];};
static void policy_init(struct nf_otv2_location_policy *p){
    volatile struct nf_otv2_location_policy *d=p;d->uuid=own_id;d->uuid_bytes=7;
    d->unix_seconds=1700000000;d->accuracy_m=7;d->known_mask=15;
}
/* Eine eigene synthetische Quelle, auch fuer Produktionsmodell-Inputs.
 * App0 traegt KEINEN ItsPduHeader; LPV liegt dennoch voll imGN-Kopf. */
uint32_t nf_its_g5_otv2_test_fixture(uint32_t index,uint8_t *p,uint32_t cap,uint32_t *format){
    if(index>10u || cap<128u)return 0;fill(p,128,0);volatile uint8_t *d=p;
    uint32_t h=index==1u?26u:24u,g=h+8u,app=index==8u?7u:index==10u?32u:0u;
    d[0]=h==26u?0x88:8;if(h==26u)d[24]=7;
    d[h]=0xaa;d[h+1]=0xaa;d[h+2]=3;d[h+6]=0x89;d[h+7]=0x47;
    d[g]=index==1u?0x10:0x11;d[g+2]=0x0d;d[g+3]=1;d[g+4]=index==1u?0x10:0x20;d[g+5]=0x50;
    d[g+9]=(uint8_t)(app+4u);d[g+10]=10;
    fill(p+g+12,24,0xff);
    be32(p+g+24,index==1u?UINT32_MAX:index==7u?900000001u:index==9u?(uint32_t)-900000000:123456789u);
    be32(p+g+28,index==1u?UINT32_MAX:index==9u?(uint32_t)-1800000000:(uint32_t)-987654321);
    d[g+40]=0xca;d[g+41]=0xfe;d[g+42]=1;d[g+43]=3;
    if(app)for(uint32_t i=0;i<7;i++)d[g+44+i]=own_id[i];
    if(index==3u)d[1]=0x40;if(index==4u)d[g]=0x12;if(index==5u)d[g+3]=11;if(index==6u)d[g]=2;
    uint32_t n=g+44u+app;*format=2;
    if(index==1u || index==2u){uint32_t crc=UINT32_MAX;for(uint32_t i=0;i<n;i++){crc^=d[i];for(uint32_t b=0;b<8;b++)crc=(crc>>1)^((0u-(crc&1u))&0xedb88320u);}crc=~crc;for(uint32_t i=0;i<4;i++)d[n+i]=(uint8_t)(crc>>(8u*i));if(index==2u)d[n+3]^=1;*format=1;n+=4;}
    return n;
}
static int reject(uint32_t format,const uint8_t *mpdu,uint32_t n,const struct nf_otv2_location_policy *p,uint32_t cap,int expected){
    uint8_t out[520];struct {uint32_t before,value,after;} written;
    fill(out,sizeof(out),0xa5);fill(&written,sizeof(written),0xa5);
    return nf_its_g5_otv2_json(format,mpdu,n,p,out+1,cap,&written.value)==expected &&
           all(out,sizeof(out),0xa5) && all(&written,sizeof(written),0xa5);
}
static int positive(uint32_t format,const uint8_t *mpdu,uint32_t n,const struct nf_otv2_location_policy *p,const char *expected){
    uint8_t out[520],before[128];struct {uint32_t before,value,after;} written;
    for(uint32_t i=0;i<128;i++)BYTE(before,i)=((const volatile uint8_t *)mpdu)[i];
    fill(out,sizeof(out),0xa5);fill(&written,sizeof(written),0xa5);
    uint32_t count=length(expected);
    return nf_its_g5_otv2_json(format,mpdu,n,p,out+1,512,&written.value)==0 &&
           written.value==count && same(out+1,expected,count) && out[0]==0xa5 &&
           all(out+1+count,sizeof(out)-1-count,0xa5) && written.before==0xa5a5a5a5 &&
           written.after==0xa5a5a5a5 && same(mpdu,before,128);
}
uint32_t nf_its_g5_otv2_json_selftest(uint32_t *checks){
    _Alignas(4) uint8_t mpdu[128];uint32_t format=0,n=0,written=0xa5a5a5a5;
    _Alignas(struct nf_otv2_location_policy) uint8_t output[520];
    struct nf_otv2_location_policy p;*checks=0;policy_init(&p);
    n=nf_its_g5_otv2_test_fixture(0,mpdu,sizeof(mpdu),&format);
    CHECK(positive(format,mpdu,n,&p,json_default));
    CHECK(reject(format,mpdu,n,&p,31,NF_OTV2_LOCATION_CAPACITY));
    p.known_mask=14;CHECK(reject(format,mpdu,n,&p,512,NF_OTV2_LOCATION_POLICY));
    policy_init(&p);p.accuracy_m=UINT32_MAX;CHECK(reject(format,mpdu,n,&p,512,NF_OTV2_LOCATION_ACCURACY));
    policy_init(&p);p.uuid=(const uint8_t *)"bad\"id";p.uuid_bytes=6;CHECK(reject(format,mpdu,n,&p,512,NF_OTV2_LOCATION_UUID));
    policy_init(&p);p.uuid_bytes=0;CHECK(reject(format,mpdu,n,&p,512,NF_OTV2_LOCATION_UUID));
    policy_init(&p);n=nf_its_g5_otv2_test_fixture(1,mpdu,sizeof(mpdu),&format);p.unix_seconds=0;p.accuracy_m=0;
    CHECK(positive(format,mpdu,n,&p,json_negative));
    const int errors[6]={-206,-203,-303,-306,-302,-1609};policy_init(&p);
    for(uint32_t i=2;i<8;i++){n=nf_its_g5_otv2_test_fixture(i,mpdu,sizeof(mpdu),&format);CHECK(reject(format,mpdu,n,&p,512,errors[i-2]));}
    n=nf_its_g5_otv2_test_fixture(8,mpdu,sizeof(mpdu),&format);p.uuid=mpdu+76;
    CHECK(positive(format,mpdu,n,&p,json_default));
    {
        union {struct shared_policy_frame typed;uint8_t bytes[128];} shared;
        n=nf_its_g5_otv2_test_fixture(10,shared.bytes,sizeof(shared.bytes),&format);
        policy_init(&shared.typed.policy);
        CHECK(offsetof(struct shared_policy_frame,policy)==80 && sizeof(shared)==128);
        CHECK(positive(format,shared.bytes,n,&shared.typed.policy,json_default));
    }
    policy_init(&p);n=nf_its_g5_otv2_test_fixture(0,mpdu,sizeof(mpdu),&format);fill(output,sizeof(output),0xa5);
    CHECK(nf_its_g5_otv2_json(format,NULL,n,&p,output+1,512,&written)==NF_ITS_OTV2_ARGUMENT);
    CHECK(nf_its_g5_otv2_json(99,mpdu,n,&p,output+1,512,&written)==NF_ITS_INPUT_FORMAT);
    CHECK(nf_its_g5_otv2_json(format,mpdu,n,&p,mpdu,1,&written)==NF_ITS_OTV2_ALIAS);
    CHECK(nf_its_g5_otv2_json(format,mpdu,n,&p,output+1,512,(uint32_t *)(void *)mpdu)==NF_ITS_OTV2_ALIAS);
    CHECK(nf_its_g5_otv2_json(format,mpdu,n,&p,(uint8_t *)&p,sizeof(p),&written)==NF_ITS_OTV2_ALIAS);
    p.uuid=output+511;p.uuid_bytes=1;
    CHECK(nf_its_g5_otv2_json(format,mpdu,n,&p,output+1,512,&written)==NF_ITS_OTV2_ALIAS);
    CHECK(all(output,sizeof(output),0xa5) && written==0xa5a5a5a5);
    return 0;
}
void nf_its_g5_otv2_test_abi(uint32_t *out){
    out[0]=7;out[1]=sizeof(struct nf_otv2_location_policy);out[2]=_Alignof(struct nf_otv2_location_policy);
    out[3]=offsetof(struct nf_otv2_location_policy,uuid_bytes);out[4]=offsetof(struct nf_otv2_location_policy,known_mask);
    out[5]=NF_OTV2_LOCATION_JSON_MAX;out[6]=NF_OTV2_LOCATION_UUID_MAX;
}
