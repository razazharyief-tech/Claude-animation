# Video prompt — Scene <NN> Beat <B>

START STATE: <matches the start frame exactly>
DURATION: <s> (beat <s>; VO: "<words>")
CHARACTER ACTION: <who> <action>: <start pose> -> <end pose>; hold 0–<t>, action <t>–<t>, settle/hold to end
BODY: only <parts> move; limbs stay single thick lines
FACE: <expr A> until "<word>" at <t> s -> <expr B>; blink at <t>; mouth flaps only on "<quoted line>"
OBJECTS: <prop> <path + ease>; <prop> fixed
ENVIRONMENT: <secondary motion + timing>; buildings/ground/signage static
CAMERA: <move>, eased; <shake at t, decay 0.3 s or none>
MOTION INTENSITY: <low/medium/high>; exaggeration only on <event>
END STATE: <final frame>
TRANSITION OUT: <continuous move / push into object / wipe by object / hold for dissolve / hard cut>
MUST STAY STILL: <list>
MUST NOT CHANGE: character design, colours, outline thickness, head shape, set layout
HYBRID LOCK: characters stay flat 2D drawings (no 3D volume, no back-view turnaround); environment stays full 3D with correct perspective/parallax; characters take scene light tint + one contact shadow
