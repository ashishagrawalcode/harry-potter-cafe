# Asset Pipeline & Manifest

> **Status:** Master assets remain outside Git; only optimized web-ready assets enter `apps/web/public/assets/` or Supabase Storage.

## Pipeline
1. **Master Assets (External Shared Storage)**: Raw Higgsfield videos (`CIN-001`..`CIN-006`), extracted clips, keyframes, audio, Blender source files, fonts.
2. **Processing**: FFmpeg for scene/audio extraction → Blender for 3D models/environments → optimized `.glb`, textures, and compressed web media.
3. **Rule**: Do not commit uncompressed raw videos or `.blend1` files to the repository.
