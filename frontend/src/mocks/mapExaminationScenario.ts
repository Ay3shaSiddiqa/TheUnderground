export const mapExaminationScenario = {
  eventId:'MAP_EXAMINATION', visualState:'USING_MAP', selectedItem:'MAP',
  participants:{ahsan:'HOLDING_MAP',hamza:'THINKING',riya:'POINTING_AT_MAP',areeba:'EXAMINING_MAP'},
  objects:{map:{visible:true,unfolded:true}},animation:{type:'STATIC_POSE',active:false},
} as const
