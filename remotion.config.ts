import {Config} from '@remotion/cli/config';

// AMD RX 6600 via ANGLE → EGL (verified: "ANGLE (AMD Radeon RX 6600 … OpenGL ES 3.2)").
// Alternatives that also work here: 'vulkan'. Fallback without GPU: 'swangle'.
Config.setChromiumOpenGlRenderer('angle-egl');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
