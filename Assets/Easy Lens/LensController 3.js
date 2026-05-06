// Main Controller
//
// Made with Easy Lens

//@input Component.ScriptComponent face_retouch
//@input Component.ScriptComponent bday_bg
//@input Component.ScriptComponent touch_capture
//@input Component.ScriptComponent final_color_grade
//@input Component.ScriptComponent subtle_sparkles
//@input Component.ScriptComponent photo_frame_left
//@input Component.ScriptComponent happy_birthday_title
//@input Component.ScriptComponent confetti_particles
//@input Component.ScriptComponent photo_caption


try {

// Tunable parameters
var titleBobAmplitude = 0.01;
var frameBobAmplitude = 0.012;
var bobSpeed = 0.8;

var sparklesPulseMin = 0.5;
var sparklesPulseMax = 0.9;
var sparklesPulseSpeed = 1.6;

var confettiDriftSpeed = 0.28;
var confettiTurbulence = 0.08;
var confettiLifetime = 5.0;
var confettiRotationSpeed = 0.35;

var bgSaturationBoost = 1.05;
var bgBrightness = 1.0;

var retouchAutoMode = true;

var captionEditable = true;
var captionTextColor = new vec4(0.12, 0.12, 0.18, 1.0);
var captionShadowColor = new vec4(0.0, 0.0, 0.0, 0.5);
var captionOutlineColor = new vec4(1.0, 1.0, 1.0, 0.65);

var titleShadowColor = new vec4(0.0, 0.0, 0.0, 0.55);
var titleOutlineColor = new vec4(1.0, 1.0, 1.0, 0.8);

var frameColor = new vec4(1.0, 1.0, 1.0, 1.0);
var frameWidth = 0.08;

var allowDoubleTapUI = false;
var blockDefaultTouches = true;

// Internal state
var timeAccum = 0.0;
var titleBasePos = null;
var captionBaseOffsetY = 0.06; // vertical gap below title for caption
var frameBasePos = null;
var initialSparklesBrightness = null;

// Helper: safe multiline title text
function multilineTitle(s) {
    // Insert a line break before "Birthday" to keep a stylish two-line layout on small screens
    return s.replace("Happy Birthday", "Happy\nBirthday");
}

// Initialize on start
var onStart = script.createEvent("OnStartEvent");
onStart.bind(function() {
    // Keep user visible over background
    script.bday_bg.useSegmentation = true;
    script.bday_bg.saturation = bgSaturationBoost;
    script.bday_bg.brightness = bgBrightness;

    // Ensure retouch is active and natural
    script.face_retouch.autoMode = retouchAutoMode;

    // Subtle sparkles configured; store base brightness for pulsation
    initialSparklesBrightness = script.subtle_sparkles.brightness;

    // Confetti continuous gentle drift
    script.confetti_particles.emitPoint = 0; // all over screen
    script.confetti_particles.speed = confettiDriftSpeed;
    script.confetti_particles.turbulence = confettiTurbulence;
    script.confetti_particles.lifetime = confettiLifetime;
    script.confetti_particles.rotationSpeed = confettiRotationSpeed;

    // Title setup and safe region (anchored UI)
    script.happy_birthday_title.text = multilineTitle("Happy Birthday");
    script.happy_birthday_title.shadowEnabled = true;
    script.happy_birthday_title.shadowColor = titleShadowColor;
    script.happy_birthday_title.outlineEnabled = true;
    script.happy_birthday_title.outlineColor = titleOutlineColor;
    script.happy_birthday_title.outlineThickness = 0.15;
    script.happy_birthday_title.forceSafeRegion(true);
    titleBasePos = script.happy_birthday_title.position;

    // Photo frame on the left with printed look
    script.photo_frame_left.frameMode = 2; // Color
    script.photo_frame_left.solidFrameColor = frameColor;
    script.photo_frame_left.solidFrameWidth = frameWidth;
    frameBasePos = script.photo_frame_left.position;

    // Caption positioned under the Happy Birthday title at the top center
    script.photo_caption.enabled = true;
    script.photo_caption.editable = captionEditable;
    script.photo_caption.text = "Write Your Name";
    script.photo_caption.color = captionTextColor;
    script.photo_caption.shadowEnabled = true;
    script.photo_caption.shadowColor = captionShadowColor;
    script.photo_caption.outlineEnabled = true;
    script.photo_caption.outlineColor = captionOutlineColor;
    script.photo_caption.outlineThickness = 0.08;
    script.photo_caption.alignment = 1; // center
    script.photo_caption.forceSafeRegion(true);

    // Touch configuration for capture
    script.touch_capture.blockDefaultTouches = blockDefaultTouches;
    script.touch_capture.allowDoubleTap = allowDoubleTapUI;

    // Begin animations
    var updateEvent = script.createEvent("UpdateEvent");
    updateEvent.bind(updateLoop);
});

// Per-frame animation loop
function updateLoop() {
    var dt = getDeltaTime();
    timeAccum += dt;

    // Gentle vertical bob for title
    if (!titleBasePos) {
        titleBasePos = script.happy_birthday_title.position;
    }
    var titleOffsetY = Math.sin(timeAccum * bobSpeed * Math.PI * 2.0) * titleBobAmplitude;
    var animatedTitlePosY = titleBasePos.y + titleOffsetY;
    script.happy_birthday_title.position = new vec2(titleBasePos.x, animatedTitlePosY);

    // Keep caption directly under the animated title, following the same bob
    var captionPos = new vec2(titleBasePos.x, animatedTitlePosY + captionBaseOffsetY);
    script.photo_caption.position = captionPos;

    // Gentle vertical bob for photo frame (slightly phase shifted)
    if (!frameBasePos) {
        frameBasePos = script.photo_frame_left.position;
    }
    var frameOffsetY = Math.sin((timeAccum + 0.35) * bobSpeed * Math.PI * 2.0) * frameBobAmplitude;
    script.photo_frame_left.position = new vec2(frameBasePos.x, frameBasePos.y + frameOffsetY);

    // Sparkles brightness pulse to simulate candle twinkle energy
    var pulse = (Math.sin(timeAccum * sparklesPulseSpeed * Math.PI * 2.0) + 1.0) * 0.5; // 0..1
    var brightness = MathUtils.lerp(sparklesPulseMin, sparklesPulseMax, pulse);
    script.subtle_sparkles.brightness = brightness;
}

// Tap to capture and place photo into frame
// NOTE: Actual camera capture insertion is handled by the Picture in Picture block internally when capture occurs.
// We trigger the capture intent on tap by toggling and re-enabling the frame to refresh its content feel.
// If a dedicated camera API were exposed, we would call it here. This is a lightweight visual refresh.
script.touch_capture.onTap.add(function(x, y) {
    // Brief visual nudge on tap: tiny rotation pulse and reset to help emphasize capture moment
    var originalRot = script.photo_frame_left.rotation;
    var tiltAmount = 2.5; // degrees
    script.photo_frame_left.rotation = originalRot + tiltAmount;

    var d1 = script.createEvent("DelayedCallbackEvent");
    d1.bind(function() {
        script.photo_frame_left.rotation = originalRot;
    });
    d1.reset(0.08);
});

// Keep color grading natural, slightly sharper output for quality
(function setupColorGrade() {
    script.final_color_grade.sharpen = 0.35;
    script.final_color_grade.vibrance = 1.12;
    script.final_color_grade.saturation = 1.05;
    script.final_color_grade.exposure = 1.0;
    // Keep existing LUT selection; only adjust intensity subtly if needed
    script.final_color_grade.colorCorrectionIntensity = 0.65;
})();

} catch(e) {
  print("error in controller");
  print(e);
}
