import * as T from 'three'

// HDR scene target with an independent depth sample for contact shading and air.
export function atmosphere(renderer,uniforms,hdr){
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:depth,type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=.685
 const scene=new T.Scene()
 const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{...uniforms,colorPass:{value:target.texture},depthPass:{value:depth}},
   depthTest:false,depthWrite:false,toneMapped:true,
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   uniform sampler2D colorPass,depthPass,surface;
   uniform vec2 res;
   uniform vec3 flash[4],origin[4];
   uniform float tm;
   uniform mat4 unproject;
   float viewDist(vec2 uv){
      float z=texture2D(depthPass,uv).r;
      return 18000./(18000.-z*17999.);
   }
   void main(){
      vec2 uv=gl_FragCoord.xy/res;
      vec3 direction=(unproject*vec4(uv*2.-1.,.5,1.)).xyz;
      float z=viewDist(uv);
      float dist=min(z*length(direction),7200.);
      vec3 ray=normalize(direction);
      vec3 rgb=texture2D(colorPass,uv).rgb;
      // Depth valley test uses opposed samples to reject single silhouette edges.
      float occ=0.;
      if(z<5400.){
       for(int i=0;i<4;i++){
         float a=float(i)*.785398;
         vec2 off=vec2(cos(a),sin(a))*clamp(4750./z,1.8,10.)/res;
         vec2 d=z-vec2(viewDist(uv-off),viewDist(uv+off));
         vec2 v=smoothstep(vec2(.7),vec2(9.),d)*(1.-smoothstep(vec2(22.),vec2(62.),abs(d)));
         occ+=max(0.,v.x+v.y-.63);
       }
      }
      rgb*=max(.66,1.-.105*occ);
      vec3 glow=max(vec3(0.),textureLod(colorPass,uv,2.).rgb-.53)*.27;
      glow+=max(vec3(0.),textureLod(colorPass,uv,3.8).rgb-.41)*.24;
      glow+=max(vec3(0.),textureLod(colorPass,uv,5.1).rgb-.37)*.16;
      // Integrate a shallow, drifting layer and scattered light up to the visible surface.
      float stride=dist/7.;
      vec3 fog=vec3(0.);
      float tau=1.;
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      for(int i=0;i<7;i++){
         vec3 p=cameraPosition+ray*stride*(float(i)+.28+.41*jitter);
         float density=exp(-max(p.y+194.,0.)*.0035)*(.57+textureLod(surface,p.xz*.0007+vec2(.002,.001)*tm,2.).a);
         float opacity=1.-exp(-.000095*stride*density);
         vec3 aerosol=vec3(.245,.29,.44);
         for(int j=0;j<4;j++){
            vec3 l=(origin[j]-p)*.0017;
            aerosol+=flash[j]*(.92/(.42+dot(l,l)));
         }
         fog+=tau*opacity*aerosol;
         tau*=1.-opacity;
      }
      rgb=rgb*tau+fog+glow;
      // Textures and illustration colours use display values. Convert to linear
      // scene values before the single Three.js ACES fit and sRGB transfer.
      vec3 linear=pow(max(rgb,vec3(0.)),vec3(2.16));
      gl_FragColor=vec4(linear*(1.+.46*linear),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
   }`
 }))
 pass.frustumCulled=false;scene.add(pass)
 return {target,draw(camera){renderer.setRenderTarget(null);renderer.render(scene,camera)}}
}
