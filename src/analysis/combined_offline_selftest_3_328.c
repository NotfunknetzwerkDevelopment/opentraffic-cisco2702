/* Eigener rein synthetischer Offline-Gesamteinstieg, kein AP-Startup.
 * Bestehende Decoder/Testdateien bleiben getrennte Translation Units.
 */
#include <stdint.h>
extern uint32_t nf_rx_snapshot_selftest(uint32_t *);
extern uint32_t nf_rx_layout_selftest(uint32_t *);
extern uint32_t nf_its_g5_selftest(uint32_t *);
extern uint32_t nf_gn_shb_selftest(uint32_t *);
extern uint32_t nf_snapshot_shb_selftest(uint32_t *);
extern uint32_t nf_its_pdu_header_selftest(uint32_t *);

/* expected/count/failure_line/state; state0=unbetreten,1=aktiv,
 * 2=Testfehler,3=Zaehlerabweichung,4=erfolgreich. Keine Atomizitaetszusage. */
static volatile uint32_t results[6][4];
uint32_t nf_all_offline_selftest(uint32_t *checks) {
    *checks=0;
    for(uint32_t i=0;i<6;i++)for(uint32_t j=0;j<4;j++)results[i][j]=0;
#define RUN(i,fn,want) do { \
    uint32_t n=0;results[i][0]=(want);results[i][3]=1; \
    uint32_t failure=fn(&n);results[i][1]=n;results[i][2]=failure;*checks+=n; \
    if(failure){results[i][3]=2;return (((i)+1u)<<24)|(failure&0x00ffffffu);} \
    if(n!=(want)){results[i][3]=3;return (((i)+1u)<<24)|0x00fffffeu;} \
    results[i][3]=4; \
} while(0)
    RUN(0,nf_rx_snapshot_selftest,14132u);
    RUN(1,nf_rx_layout_selftest,2085u);
    RUN(2,nf_its_g5_selftest,1019u);
    RUN(3,nf_gn_shb_selftest,2247u);
    RUN(4,nf_snapshot_shb_selftest,447u);
    RUN(5,nf_its_pdu_header_selftest,1215u);
#undef RUN
    return 0;
}
uint32_t nf_all_offline_results(uint32_t *out) {
    for(uint32_t i=0;i<6;i++)for(uint32_t j=0;j<4;j++)((volatile uint32_t *)out)[i*4+j]=results[i][j];
    return 0;
}
