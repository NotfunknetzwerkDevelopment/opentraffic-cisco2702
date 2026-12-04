#include <stdint.h>
#include "notfunk_bootrom_owned_357.h"
extern int nf_bootrom_diag_putc_358(uint32_t);
extern uint32_t nf_br357_selftest(uint32_t *);
volatile uint32_t nf_bootrom_diag_bss_canary_358;
static int text(const char *s){while(*s){int r=nf_bootrom_diag_putc_358((uint8_t)*s++);if(r)return r;}return 0;}
static int hex(uint32_t v){const char *h="0123456789ABCDEF";for(uint32_t i=0;i<8;i++){int r=nf_bootrom_diag_putc_358((uint8_t)h[v>>28]);if(r)return r;v<<=4;}return 0;}
/* Neue CPU-/RAM-Diagnose, keine alte241Suite. Testmake() darf nur seinen
 * synthetischen RAMkontext zuruecksetzen, niemals produktiven DMAreclaim.
 * Canary wird VOR jedem Test-/Gatecall gelesen; Startup-BSSfehler bleiben
 * sichtbar und fuehren zum Skip, statt durch Testmake() verdeckt zu werden.
 * Defaultadapter ist ein echter Ccall, muss gelinkt nur li-1810/blr enthalten.
 * Eigener51B-Frame: overall,Cstatus,Count,Defaultresult,BSSvorher. KeinRFflag.
 */
int nf_bootrom_diag_main_358(void){
 uint32_t before=nf_bootrom_diag_bss_canary_358;
 uint32_t count=0,cstatus=UINT32_MAX,blocked=UINT32_MAX;
 int status=-859;
 if(!before){
  cstatus=nf_br357_selftest(&count);
  blocked=(uint32_t)nf_bootrom_owned_357_ppc_run((const uint8_t *)0,0,NF_BR357_ALL_CONDITIONS);
  status=cstatus||count!=230u||blocked!=(uint32_t)NF_BR357_BLOCKED?-858:0;
 }
 const uint32_t fields[5]={(uint32_t)status,cstatus,count,blocked,before};
 int r=text("NFBRD358:");if(r)return r;
 for(uint32_t i=0;i<5;i++){r=hex(fields[i]);if(r)return r;}
 r=text("\r\n");return r?r:status;
}
