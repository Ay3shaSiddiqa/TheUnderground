export const mapExaminationScenario = {
  eventId:'MAP_EXAMINATION', visualState:'USING_MAP', selectedItem:'MAP',
  participants:{ahsan:'HOLDING_MAP',bakar:'THINKING',ayesha:'POINTING_AT_MAP',kiran:'EXAMINING_MAP'},
  objects:{map:{visible:true,unfolded:true}},animation:{type:'STATIC_POSE',active:false},
} as const
