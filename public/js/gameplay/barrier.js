// Signed Z faces the protected end of the court. Match server/gameplay/duel.py.
export function contain(actor, limit) {
    if (limit < 0 ? actor.z > limit : actor.z < limit) {
        actor.z = limit;
        actor.vz = 0;
    }
}
export function buildBarrier(THREE, parent, map) {
    const group = new THREE.Group();
    group.name = 'duel-gates';
    const geometry = new THREE.PlaneGeometry(map.width - 1, 4.5);
    const material = new THREE.ShaderMaterial({
        side: THREE.DoubleSide, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 v; void main(){float stripe=step(.83,fract(v.x*54.+v.y*9.));float edge=1.-smoothstep(.0,.09,v.y);gl_FragColor=vec4(.38,.83,1.,.13+.105*stripe+.55*edge);}'
    });
    for (const side of [-1, 1]) {
        const screen = new THREE.Mesh(geometry, material);
        screen.position.set(0, 2.25, side * (map.barrier - .22));
        group.add(screen);
    }
    parent.add(group);
    return group;
}
