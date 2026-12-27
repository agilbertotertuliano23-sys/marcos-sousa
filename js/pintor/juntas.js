// Dobra das juntas sem perder volume (quatérnios duplos), igual ao "Preserve Volume" do Blender.
// O padrão do three.js mistura matrizes, e o ombro, o cotovelo e a cintura murcham quando dobram.
import * as T from 'three';
const S = T.ShaderChunk;
S.skinning_pars_vertex = S.skinning_pars_vertex.replace(/#endif\s*$/, `
  vec4 giroDe( const in mat4 m ) {
    float t = m[0][0] + m[1][1] + m[2][2]; vec4 q;
    if ( t > 0. ) { float s = sqrt( t + 1. ) * 2.; q = vec4( m[1][2] - m[2][1], m[2][0] - m[0][2], m[0][1] - m[1][0], .25 * s * s ) / s; }
    else if ( m[0][0] > m[1][1] && m[0][0] > m[2][2] ) { float s = sqrt( 1. + m[0][0] - m[1][1] - m[2][2] ) * 2.; q = vec4( .25 * s * s, m[1][0] + m[0][1], m[2][0] + m[0][2], m[1][2] - m[2][1] ) / s; }
    else if ( m[1][1] > m[2][2] ) { float s = sqrt( 1. + m[1][1] - m[0][0] - m[2][2] ) * 2.; q = vec4( m[1][0] + m[0][1], .25 * s * s, m[2][1] + m[1][2], m[2][0] - m[0][2] ) / s; }
    else { float s = sqrt( 1. + m[2][2] - m[0][0] - m[1][1] ) * 2.; q = vec4( m[2][0] + m[0][2], m[2][1] + m[1][2], .25 * s * s, m[0][1] - m[1][0] ) / s; }
    return normalize( q );
  }
  vec4 vezes( const in vec4 a, const in vec4 b ) { return vec4( a.w * b.xyz + b.w * a.xyz + cross( a.xyz, b.xyz ), a.w * b.w - dot( a.xyz, b.xyz ) ); }
  void somaOsso( const in float i, const in float w, inout vec4 guia, inout vec4 r, inout vec4 d ) {
    if ( w <= 0. ) return;
    mat4 m = getBoneMatrix( i ); vec4 q = giroDe( m ), t = .5 * vezes( vec4( m[3].xyz, 0. ), q );
    if ( guia == vec4( 0. ) ) guia = q;
    float k = dot( guia, q ) < 0. ? - w : w; r += q * k; d += t * k;
  }
  mat4 juntaSuave( const in vec4 osso, const in vec4 peso ) {
    vec4 g = vec4( 0. ), r = vec4( 0. ), d = vec4( 0. );
    somaOsso( osso.x, peso.x, g, r, d ); somaOsso( osso.y, peso.y, g, r, d ); somaOsso( osso.z, peso.z, g, r, d ); somaOsso( osso.w, peso.w, g, r, d );
    float n = length( r ); r /= n; d /= n; vec3 t = 2. * ( r.w * d.xyz - d.w * r.xyz + cross( r.xyz, d.xyz ) );
    float x = r.x, y = r.y, z = r.z, w = r.w;
    return mat4( 1. - 2. * ( y * y + z * z ), 2. * ( x * y + w * z ), 2. * ( x * z - w * y ), 0., 2. * ( x * y - w * z ), 1. - 2. * ( x * x + z * z ), 2. * ( y * z + w * x ), 0.,
      2. * ( x * z + w * y ), 2. * ( y * z - w * x ), 1. - 2. * ( x * x + y * y ), 0., t, 1. );
  }
#endif`);
S.skinbase_vertex = `#ifdef USE_SKINNING
  mat4 boneMatX = juntaSuave( skinIndex, skinWeight ), boneMatY = boneMatX, boneMatZ = boneMatX, boneMatW = boneMatX;
#endif`;
