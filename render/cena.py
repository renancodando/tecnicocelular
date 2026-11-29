# RNCWEB · cena fotorrealista do celular para o Cycles. Gera a sequência de quadros que o site toca na rolagem.
# uso: venv/bin/python render/cena.py --saida pasta [--quadros 0,40,108] [--amostras 64] [--res 1080] [--hdri arquivo.hdr]
import argparse
import math
import os
import sys

import bpy  # o bpy precisa vir antes: é ele que expõe bmesh e mathutils
import bmesh
from mathutils import Euler, Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(AQUI, 'texturas')

W, H, D = 0.0706, 0.1466, 0.00825
R, RB = 0.0098, 0.0011

PECAS = [
    ('soc', 'chip', 0.38, 0.3, 0.21, 0.25, 0.0012),
    ('nand', 'chip', 0.13, 0.28, 0.17, 0.21, 0.0009),
    ('pmic', 'chip', 0.66, 0.57, 0.11, 0.12, 0.0007),
    ('carga', 'chip', 0.77, 0.26, 0.08, 0.09, 0.0006),
    ('audio', 'chip', 0.45, 0.66, 0.09, 0.09, 0.0006),
    ('rf', 'blindagem', 0.04, 0.62, 0.3, 0.3, 0.0014),
    ('wlan', 'blindagem', 0.6, 0.05, 0.32, 0.15, 0.0012),
    ('bat', 'conector', 0.86, 0.48, 0.09, 0.17, 0.001),
    ('tela', 'conector', 0.04, 0.05, 0.15, 0.1, 0.001),
    ('cam', 'conector', 0.3, 0.06, 0.13, 0.08, 0.001),
]
PLACA = dict(w=0.062, h=0.046, z=0.045)
PLATO = Vector((0.0172, 0, 0.0549))


# ---------- geometria ----------

def caixa(nome, w, h, d, r=0.0, rb=0.0, perfil=0.66, seg=20, seg_b=6):
    """Bloco arredondado: cantos em superelipse no plano XZ e bordas boleadas na espessura (Y)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
    if r > 0:
        cantos = [e for e in bm.edges if abs((e.verts[1].co - e.verts[0].co).normalized().y) > 0.99]
        bmesh.ops.bevel(bm, geom=cantos, offset=r, offset_type='OFFSET', segments=seg, profile=perfil, affect='EDGES', clamp_overlap=True)
    if rb > 0:
        bm.normal_update()
        bordas = []
        for e in bm.edges:
            planos = [abs(f.normal.y) > 0.999 for f in e.link_faces]
            if len(planos) == 2 and any(planos) and not all(planos):
                bordas.append(e)
        bmesh.ops.bevel(bm, geom=bordas, offset=rb, offset_type='OFFSET', segments=seg_b, profile=0.5, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(38))
    return me


def cilindro(nome, r, prof, seg=64, bisel=0.0, copo=None):
    """Cilindro ao longo de Y. copo=(raio_interno, profundidade) abre um poço no topo (anel de lente)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=prof)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(-90), 3, 'X'))
    bm.normal_update()
    topo = max(bm.faces, key=lambda f: f.calc_center_median().y)
    if copo:
        ri, fundo = copo
        bmesh.ops.inset_region(bm, faces=[topo], thickness=r - ri, depth=0)
        bmesh.ops.translate(bm, verts=list(topo.verts), vec=(0, -fundo, 0))
    if bisel > 0:
        borda = [e for e in bm.edges if all(abs(v.co.y - prof / 2) < 1e-7 for v in e.verts) and all(abs(v.co.xz.length - r) < 1e-6 for v in e.verts)]
        if borda:
            bmesh.ops.bevel(bm, geom=borda, offset=bisel, offset_type='OFFSET', segments=4, profile=0.5, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(40))
    return me


def uv_plano(me, w, h, espelhar=False):
    if not me.uv_layers:
        me.uv_layers.new()
    uv = me.uv_layers.active.data
    for loop in me.loops:
        co = me.vertices[loop.vertex_index].co
        u = co.x / w + 0.5
        uv[loop.index].uv = (1 - u if espelhar else u, co.z / h + 0.5)


def objeto(nome, me, pai, loc=(0, 0, 0), mats=()):
    ob = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = pai
    ob.location = loc
    for m in mats:
        ob.data.materials.append(m)
    return ob


def aplicar_modificadores(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    novo = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = novo


# ---------- materiais ----------

def principled(nome, **p):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    for chave, valor in p.items():
        entrada = b.inputs.get(chave.replace('_', ' '))
        if entrada is not None:
            entrada.default_value = valor
    return m


def hexa(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (a,)


def imagem(nome, cor=True):
    img = bpy.data.images.load(os.path.join(TEX, nome), check_existing=True)
    img.colorspace_settings.name = 'sRGB' if cor else 'Non-Color'
    return img


def textura(m, nome, entrada, cor=True, forca=None):
    nt = m.node_tree
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = imagem(nome, cor)
    t.interpolation = 'Cubic'
    b = nt.nodes['Principled BSDF']
    if entrada == 'Normal':
        bump = nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = forca or 0.3
        nt.links.new(t.outputs['Color'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    else:
        nt.links.new(t.outputs['Color'], b.inputs[entrada])
    return t


def ruido_rugosidade(m, base, amplitude, escala=900.0):
    nt = m.node_tree
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = escala
    n.inputs['Detail'].default_value = 6
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = base - amplitude
    mr.inputs['To Max'].default_value = base + amplitude
    nt.links.new(n.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], nt.nodes['Principled BSDF'].inputs['Roughness'])


def com_opacidade(m):
    """Opacidade por objeto via Object Info › Alpha. Deixa isolar a placa sem duplicar material."""
    nt = m.node_tree
    saida = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    ligacao = saida.inputs['Surface'].links[0]
    shader = ligacao.from_socket
    info = nt.nodes.new('ShaderNodeObjectInfo')
    transp = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(info.outputs['Alpha'], mix.inputs['Fac'])
    nt.links.new(transp.outputs['BSDF'], mix.inputs[1])
    nt.links.new(shader, mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], saida.inputs['Surface'])


def material_titanio():
    m = principled('titanio', Base_Color=hexa('#7a7771'), Metallic=1.0, Roughness=0.3, Anisotropic=0.55, Coat_Weight=0.25, Coat_Roughness=0.15)
    ruido_rugosidade(m, 0.3, 0.05, 2400)
    # linhas de antena: faixas de plástico mascaradas pela coordenada do objeto, exatas na curva do aro
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    coord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(coord.outputs['Object'], sep.inputs['Vector'])

    def faixa(eixo, centro, largura):
        sub = nt.nodes.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = centro
        nt.links.new(sep.outputs[eixo], sub.inputs[0])
        ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'
        nt.links.new(sub.outputs[0], ab.inputs[0])
        lt = nt.nodes.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = largura
        nt.links.new(ab.outputs[0], lt.inputs[0])
        return lt.outputs[0]

    masc = None
    for eixo, c in (('X', 0.021), ('X', -0.021), ('Z', 0.0585), ('Z', -0.0585)):
        f = faixa(eixo, c, 0.00028)
        if masc is None:
            masc = f
        else:
            mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'
            nt.links.new(masc, mx.inputs[0]); nt.links.new(f, mx.inputs[1]); masc = mx.outputs[0]
    plast = nt.nodes.new('ShaderNodeBsdfPrincipled')
    plast.inputs['Base Color'].default_value = hexa('#5d5a55')
    plast.inputs['Roughness'].default_value = 0.6
    mix = nt.nodes.new('ShaderNodeMixShader')
    saida = nt.nodes['Material Output']
    nt.links.new(masc, mix.inputs['Fac'])
    nt.links.new(b.outputs['BSDF'], mix.inputs[1])
    nt.links.new(plast.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], saida.inputs['Surface'])
    return m


def material_tela():
    m = principled('tela', Base_Color=(0, 0, 0, 1), Roughness=0.04, Coat_Weight=1.0, Coat_Roughness=0.01, Specular_IOR_Level=0.5)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    uv = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'], sep.inputs['Vector'])
    desce = nt.nodes.new('ShaderNodeMath'); desce.operation = 'SUBTRACT'; desce.inputs[0].default_value = 1.0
    nt.links.new(sep.outputs['Y'], desce.inputs[1])
    masc = nt.nodes.new('ShaderNodeMapRange'); masc.name = 'reparo'; masc.interpolation_type = 'SMOOTHSTEP'
    nt.links.new(desce.outputs[0], masc.inputs['Value'])
    limpa = nt.nodes.new('ShaderNodeTexImage'); limpa.image = imagem('tela_limpa.png')
    quebrada = nt.nodes.new('ShaderNodeTexImage'); quebrada.image = imagem('tela_quebrada.png')
    trincas = nt.nodes.new('ShaderNodeTexImage'); trincas.image = imagem('trincas.png', False)
    for t in (limpa, quebrada, trincas):
        nt.links.new(uv.outputs['UV'], t.inputs['Vector'])
    dano = nt.nodes.new('ShaderNodeValue'); dano.name = 'dano'
    dm = nt.nodes.new('ShaderNodeMath'); dm.operation = 'MULTIPLY'
    nt.links.new(masc.outputs['Result'], dm.inputs[0]); nt.links.new(dano.outputs[0], dm.inputs[1])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(dm.outputs[0], mix.inputs['Factor'])
    nt.links.new(limpa.outputs['Color'], mix.inputs[6])
    nt.links.new(quebrada.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs['Emission Color'])
    ligada = nt.nodes.new('ShaderNodeValue'); ligada.name = 'ligada'
    nt.links.new(ligada.outputs[0], b.inputs['Emission Strength'])
    # trinca de verdade no vidro: relevo no verniz só onde ainda não foi reparado
    alt = nt.nodes.new('ShaderNodeMath'); alt.operation = 'MULTIPLY'
    nt.links.new(trincas.outputs['Color'], alt.inputs[0]); nt.links.new(dm.outputs[0], alt.inputs[1])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.5; bump.inputs['Distance'].default_value = 0.0004
    nt.links.new(alt.outputs[0], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Coat Normal'])
    # faixa de luz fria que acompanha a varredura
    dist = nt.nodes.new('ShaderNodeMath'); dist.operation = 'SUBTRACT'; dist.name = 'linha'
    nt.links.new(desce.outputs[0], dist.inputs[0])
    ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'
    nt.links.new(dist.outputs[0], ab.inputs[0])
    brilho = nt.nodes.new('ShaderNodeMapRange'); brilho.inputs['From Max'].default_value = 0.0045; brilho.inputs['To Min'].default_value = 1; brilho.inputs['To Max'].default_value = 0
    nt.links.new(ab.outputs[0], brilho.inputs['Value'])
    faixa = nt.nodes.new('ShaderNodeValue'); faixa.name = 'faixa'
    forca = nt.nodes.new('ShaderNodeMath'); forca.operation = 'MULTIPLY'
    nt.links.new(brilho.outputs['Result'], forca.inputs[0]); nt.links.new(faixa.outputs[0], forca.inputs[1])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.62, 0.78, 1.0, 1)
    nt.links.new(forca.outputs[0], em.inputs['Strength'])
    soma = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(b.outputs['BSDF'], soma.inputs[0]); nt.links.new(em.outputs['Emission'], soma.inputs[1])
    nt.links.new(soma.outputs['Shader'], nt.nodes['Material Output'].inputs['Surface'])
    return m


def material_calor():
    m = bpy.data.materials.new('calor')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    uv = nt.nodes.new('ShaderNodeTexCoord')
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = imagem('calor.png')
    nt.links.new(uv.outputs['UV'], t.inputs['Vector'])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 2.2
    nt.links.new(t.outputs['Color'], em.inputs['Color'])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'], sep.inputs['Vector'])
    frente = nt.nodes.new('ShaderNodeMapRange'); frente.name = 'termo'; frente.interpolation_type = 'SMOOTHSTEP'
    frente.inputs['To Min'].default_value = 1; frente.inputs['To Max'].default_value = 0
    nt.links.new(sep.outputs['X'], frente.inputs['Value'])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    veu = nt.nodes.new('ShaderNodeMath'); veu.operation = 'MULTIPLY'; veu.inputs[1].default_value = 0.86
    nt.links.new(frente.outputs['Result'], veu.inputs[0])
    nt.links.new(veu.outputs[0], mix.inputs['Fac'])
    nt.links.new(tr.outputs['BSDF'], mix.inputs[1]); nt.links.new(em.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], nt.nodes['Material Output'].inputs['Surface'])
    return m


# ---------- montagem ----------

def montar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cena = bpy.context.scene
    pivo = bpy.data.objects.new('pivo', None)
    cena.collection.objects.link(pivo)
    camadas = {}

    def camada(nome, y, dy):
        g = bpy.data.objects.new(nome, None)
        cena.collection.objects.link(g)
        g.parent = pivo
        g.location = (0, y, 0)
        camadas[nome] = dict(obj=g, y=y, dy=dy)
        return g

    tit = material_titanio()
    vidro_preto = principled('vidro_preto', Base_Color=hexa('#020203'), Roughness=0.03, Coat_Weight=1.0, Coat_Roughness=0.01)
    fosco = principled('vidro_fosco', Base_Color=hexa('#85817a'), Roughness=0.5, Coat_Weight=0.55, Coat_Roughness=0.3, Sheen_Weight=0.25)
    ruido_rugosidade(fosco, 0.5, 0.08, 1500)
    brilho = principled('vidro_brilho', Base_Color=hexa('#86827b'), Roughness=0.12, Coat_Weight=1.0, Coat_Roughness=0.03)
    preto_fosco = principled('preto_fosco', Base_Color=hexa('#050506'), Roughness=0.85)
    anodizado = principled('anodizado', Base_Color=hexa('#0c0c0e'), Metallic=0.7, Roughness=0.35)
    aluminio = principled('aluminio', Base_Color=hexa('#8b8e93'), Metallic=1.0, Roughness=0.36)
    ruido_rugosidade(aluminio, 0.32, 0.08, 600)
    grafite = principled('grafite', Base_Color=hexa('#18191c'), Metallic=0.45, Roughness=0.45)
    cobre = principled('cobre', Base_Color=hexa('#c07c4a'), Metallic=0.9, Roughness=0.3)
    ouro = principled('ouro', Base_Color=hexa('#d9b061'), Metallic=1.0, Roughness=0.22)
    chip = principled('chip', Base_Color=hexa('#121316'), Metallic=0.15, Roughness=0.3, Coat_Weight=0.5, Coat_Roughness=0.2)
    lente_vidro = principled('safira', Base_Color=(1, 1, 1, 1), Roughness=0.0, Transmission_Weight=1.0, IOR=1.77, Thin_Film_Thickness=320.0, Thin_Film_IOR=1.38)
    elemento = principled('elemento', Base_Color=hexa('#0a0b12'), Metallic=0.2, Roughness=0.08, Coat_Weight=1.0, Thin_Film_Thickness=420.0, Thin_Film_IOR=1.5)
    flash_mat = principled('flash', Base_Color=hexa('#efe8d2'), Roughness=0.35, Coat_Weight=1.0)
    textura(flash_mat, 'blindagem.png', 'Normal', False, 0.15)
    tela_mat = material_tela()
    calor_mat = material_calor()

    # frente: vidro + display + ilha
    frente = camada('tela', -D / 2 + 0.0003, -0.078)
    objeto('vidro_frente', caixa('vidro_frente', W - 2 * RB, H - 2 * RB, 0.0006, R - RB, 0.00022), frente, mats=[vidro_preto])
    bisel = 0.0018
    tw, th = W - 2 * RB - 2 * bisel, H - 2 * RB - 2 * bisel
    me = caixa('display', tw, th, 0.00004, R - RB - bisel, 0)
    uv_plano(me, tw, th)
    objeto('display', me, frente, (0, -0.00031, 0), [tela_mat])
    objeto('ilha', caixa('ilha', 0.0186, 0.0054, 0.00006, 0.0027, 0, perfil=0.5), frente, (0, -0.00035, H / 2 - RB - bisel - 0.0052), [preto_fosco])

    oled = camada('oled', -D / 2 + 0.0013, -0.052)
    objeto('oled', caixa('oled', W - 0.003, H - 0.003, 0.0006, R - 0.0015, 0.0001), oled, mats=[grafite])
    objeto('flex_tela', caixa('flex_tela', 0.024, 0.012, 0.00015, 0.001, 0), oled, (0.006, 0.0005, -H / 2 + 0.014), [cobre])

    chassi = camada('chassi', -0.0006, -0.026)
    ch = objeto('chassi', caixa('chassi', W - 0.0026, H - 0.0026, 0.0007, R - 0.0013, 0.00012), chassi, mats=[aluminio])
    cortadores = []
    for nome, w_, h_, x_, z_ in (('furo_bat', 0.044, 0.05, -0.002, -0.026), ('furo_cam', 0.03, 0.03, PLATO.x, PLATO.z), ('furo_sp', 0.016, 0.012, -0.017, 0.05)):
        corte = objeto(nome, caixa(nome, w_, h_, 0.01, 0.004, 0), chassi, (x_, 0, z_))
        mod = ch.modifiers.new(nome, 'BOOLEAN'); mod.object = corte; mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'
        cortadores.append(corte)
    aplicar_modificadores(ch)
    for c in cortadores:
        bpy.data.objects.remove(c)
    for x_, z_ in ((-0.029, 0.066), (0.029, 0.066), (-0.029, 0.005), (0.029, 0.005), (-0.029, -0.062), (0.029, -0.062), (0, 0.066)):
        objeto('parafuso', cilindro('parafuso', 0.0007, 0.0004, 24, 0.00015), chassi, (x_, -0.0005, z_), [tit])

    aro = camada('aro', 0, 0)
    corpo = caixa('aro', W, H, D, R, RB)
    bm = bmesh.new(); bm.from_mesh(corpo); bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.y) > 0.999], context='FACES')
    bm.to_mesh(corpo); bm.free()
    banda = objeto('aro', corpo, aro, mats=[tit])
    sol = banda.modifiers.new('espessura', 'SOLIDIFY'); sol.thickness = 0.001; sol.offset = -1; sol.use_even_offset = True
    # cortadores nascem no plano XZ/eixo Y; girando 90° em X eles atravessam a base do aro
    cortes = [('usb', caixa('usb', 0.0092, 0.0032, 0.01, 0.0015, 0), (0, 0, -H / 2))]
    for i in range(6):
        for lado in (-1, 1):
            cortes.append(('furo', cilindro('furo', 0.00055, 0.01, 16), (lado * (0.0105 + i * 0.0019), 0, -H / 2)))
    cortadores = []
    for nome, me_, loc in cortes:
        c = objeto(nome, me_, aro, loc)
        c.rotation_euler = (math.radians(90), 0, 0)
        mod = banda.modifiers.new(nome, 'BOOLEAN'); mod.object = c; mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'
        cortadores.append(c)
    aplicar_modificadores(banda)
    for c in cortadores:
        bpy.data.objects.remove(c)
    botao = lambda comp: caixa('botao', 0.0013, comp, 0.0028, 0.0006, 0.0003, perfil=0.5, seg=6, seg_b=3)
    for lado, z_, comp in ((-1, 0.043, 0.006), (-1, 0.03, 0.011), (-1, 0.0165, 0.011), (1, 0.027, 0.017)):
        objeto('botao', botao(comp), aro, (lado * (W / 2 + 0.0002), 0, z_), [tit])

    # bateria, motor de vibração e alto-falante
    bat = camada('bateria', 0.0012, 0.028)
    me = caixa('bateria', 0.05, 0.074, 0.0036, 0.004, 0.0009)
    uv_plano(me, 0.05, 0.074)
    mat_bat = principled('bateria', Roughness=0.4, Coat_Weight=0.5, Coat_Roughness=0.35)
    textura(mat_bat, 'bateria.png', 'Base Color')
    objeto('bateria', me, bat, (0.001, 0, -0.022), [mat_bat])
    objeto('motor', caixa('motor', 0.022, 0.007, 0.0028, 0.0012, 0.0004), bat, (-0.014, 0, -0.064), [aluminio])
    objeto('falante', caixa('falante', 0.017, 0.007, 0.0028, 0.0012, 0.0004), bat, (0.017, 0, -0.064), [grafite])

    # placa lógica
    pl = camada('placa', 0.0012, 0.028)
    me = caixa('pcb', PLACA['w'], PLACA['h'], 0.0008, 0.003, 0.00012)
    uv_plano(me, PLACA['w'], PLACA['h'])
    mat_pcb = principled('pcb', Roughness=0.38, Coat_Weight=0.6, Coat_Roughness=0.25, Metallic=0.15)
    textura(mat_pcb, 'placa.png', 'Base Color')
    objeto('pcb', me, pl, (0, 0, PLACA['z']), [mat_pcb])
    blind = principled('blindagem', Base_Color=hexa('#c2bfb8'), Metallic=1.0, Roughness=0.3)
    textura(blind, 'blindagem.png', 'Normal', False, 0.08)
    conector = principled('conector', Base_Color=hexa('#0b0b0c'), Roughness=0.45)
    para_local = lambda px, py: (-PLACA['w'] / 2 + px * PLACA['w'], PLACA['z'] + PLACA['h'] / 2 - py * PLACA['h'])
    for nome, tipo, px, py, pw, ph, alt in PECAS:
        x_, z_ = para_local(px + pw / 2, py + ph / 2)
        w_, h_ = pw * PLACA['w'], ph * PLACA['h']
        mat = blind if tipo == 'blindagem' else chip if tipo == 'chip' else conector
        objeto(nome, caixa(nome, w_, h_, alt, 0.0002, 0.0001, perfil=0.5, seg=3, seg_b=2), pl, (x_, -0.0004 - alt / 2, z_), [mat])
        if tipo == 'conector':
            objeto('pinos', caixa('pinos', w_ * 0.8, h_ * 0.2, 0.00012, 0, 0), pl, (x_, -0.0004 - alt - 0.00006, z_ + h_ * 0.28), [ouro])
    # ~350 componentes SMD numa malha só, com três materiais por índice de face
    import random
    rnd = random.Random(77)
    bm = bmesh.new()
    feitos = 0
    while feitos < 350:
        u, v = rnd.random(), rnd.random()
        if any(px - 0.015 < u < px + pw + 0.015 and py - 0.015 < v < py + ph + 0.015 for _, _, px, py, pw, ph, _ in PECAS):
            continue
        x_, z_ = para_local(u, v)
        grande = rnd.random() > 0.85
        sx, sz = (0.0016, 0.0008) if grande else (0.001, 0.0005)
        if rnd.random() > 0.5:
            sx, sz = sz, sx
        sy = 0.0006 if grande else 0.0004
        res = bmesh.ops.create_cube(bm, size=1.0)
        idx = rnd.choice((0, 0, 1, 2))
        for vt in res['verts']:
            vt.co = Vector((vt.co.x * sx + x_, vt.co.y * sy - 0.0004 - sy / 2, vt.co.z * sz + z_))
        for f in {f for vt in res['verts'] for f in vt.link_faces}:
            f.material_index = idx
        feitos += 1
    me = bpy.data.meshes.new('smd')
    bm.to_mesh(me); bm.free()
    objeto('smd', me, pl, mats=[principled('ceramica', Base_Color=hexa('#b8a07a'), Roughness=0.5), principled('resistor', Base_Color=hexa('#151516'), Roughness=0.4), principled('tantalo', Base_Color=hexa('#7a5530'), Roughness=0.45)])
    me = bpy.data.meshes.new('calor')
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, 'X'))
    for vt in bm.verts:
        vt.co = Vector((vt.co.x * PLACA['w'], vt.co.y, vt.co.z * PLACA['h']))
    bm.to_mesh(me); bm.free()
    uv_plano(me, PLACA['w'], PLACA['h'])
    objeto('calor', me, pl, (0, -0.0024, PLACA['z']), [calor_mat])

    cams = camada('cameras', 0.0022, 0.05)
    lentes = [Vector((PLATO.x + 0.0075, 0, PLATO.z + 0.0075)), Vector((PLATO.x + 0.0075, 0, PLATO.z - 0.0075)), Vector((PLATO.x - 0.0075, 0, PLATO.z))]
    for p in lentes:
        objeto('modulo', caixa('modulo', 0.0118, 0.0118, 0.0042, 0.0012, 0.0004), cams, (p.x, 0, p.z), [anodizado])
        objeto('flex_cam', caixa('flex_cam', 0.005, 0.009, 0.00012, 0.0005, 0), cams, (p.x - 0.007, -0.0022, p.z - 0.002), [cobre])

    # traseira de vidro fosco com platô, lentes, flash, LiDAR e bobina por dentro
    tras = camada('traseira', D / 2 - 0.0003, 0.08)
    objeto('vidro_tras', caixa('vidro_tras', W - 2 * RB, H - 2 * RB, 0.0006, R - RB, 0.00022), tras, mats=[fosco])
    objeto('plato', caixa('plato', 0.0335, 0.0335, 0.0011, 0.0076, 0.00042), tras, (PLATO.x, 0.00085, PLATO.z), [brilho])
    topo = 0.00085 + 0.00055
    for p in lentes:
        anel = objeto('anel', cilindro('anel', 0.0064, 0.0017, 96, 0.00035, copo=(0.0057, 0.0011)), tras, (p.x, topo + 0.00085, p.z), [tit])
        objeto('barril', cilindro('barril', 0.0057, 0.0012, 64), tras, (p.x, topo + 0.0004, p.z), [anodizado])
        objeto('elemento', cilindro('elemento', 0.0042, 0.0002, 64), tras, (p.x, topo + 0.00105, p.z), [elemento])
        objeto('abertura', cilindro('abertura', 0.0021, 0.0002, 48), tras, (p.x, topo + 0.00112, p.z), [preto_fosco])
        objeto('safira', cilindro('safira', 0.0056, 0.00025, 96), tras, (p.x, topo + 0.0015, p.z), [lente_vidro])
    objeto('flash', cilindro('flash', 0.0023, 0.0003, 48, 0.0001), tras, (PLATO.x - 0.0075, topo + 0.00012, PLATO.z + 0.0098), [flash_mat])
    objeto('lidar', cilindro('lidar', 0.002, 0.0003, 48, 0.0001), tras, (PLATO.x - 0.0075, topo + 0.00012, PLATO.z - 0.0098), [vidro_preto])
    me = cilindro('bobina', 0.017, 0.0001, 128)
    mat_bob = principled('bobina', Metallic=0.7, Roughness=0.3)
    t = textura(mat_bob, 'bobina.png', 'Base Color')
    coord = mat_bob.node_tree.nodes.new('ShaderNodeTexCoord')
    mapa = mat_bob.node_tree.nodes.new('ShaderNodeMapping')
    mapa.inputs['Location'].default_value = (0.5, 0.5, 0)
    mapa.inputs['Scale'].default_value = (1 / 0.034, 1 / 0.034, 1)
    sep = mat_bob.node_tree.nodes.new('ShaderNodeSeparateXYZ')
    comb = mat_bob.node_tree.nodes.new('ShaderNodeCombineXYZ')
    mat_bob.node_tree.links.new(coord.outputs['Object'], sep.inputs['Vector'])
    mat_bob.node_tree.links.new(sep.outputs['X'], comb.inputs['X'])
    mat_bob.node_tree.links.new(sep.outputs['Z'], comb.inputs['Y'])
    mat_bob.node_tree.links.new(comb.outputs['Vector'], mapa.inputs['Vector'])
    mat_bob.node_tree.links.new(mapa.outputs['Vector'], t.inputs['Vector'])
    objeto('bobina', me, tras, (0, -0.00036, -0.004), [mat_bob])

    for mat in bpy.data.materials:
        if mat.name not in ('calor',):
            com_opacidade(mat)
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            ob.color = (1, 1, 1, 1)
    return pivo, camadas, tela_mat, calor_mat


# ---------- luz, câmera e render ----------

def estudio(hdri):
    cena = bpy.context.scene
    mundo = bpy.data.worlds.new('estudio')
    cena.world = mundo
    mundo.use_nodes = True
    nt = mundo.node_tree
    fundo = nt.nodes['Background']
    env = nt.nodes.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(hdri)
    coord = nt.nodes.new('ShaderNodeTexCoord')
    mapa = nt.nodes.new('ShaderNodeMapping'); mapa.name = 'giro'
    nt.links.new(coord.outputs['Generated'], mapa.inputs['Vector'])
    nt.links.new(mapa.outputs['Vector'], env.inputs['Vector'])
    nt.links.new(env.outputs['Color'], fundo.inputs['Color'])
    fundo.inputs['Strength'].default_value = 0.3
    # a câmera vê preto absoluto; os reflexos continuam vindo do estúdio
    preto = nt.nodes.new('ShaderNodeBackground'); preto.inputs['Color'].default_value = (0, 0, 0, 1)
    caminho = nt.nodes.new('ShaderNodeLightPath')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(caminho.outputs['Is Camera Ray'], mix.inputs['Fac'])
    nt.links.new(fundo.outputs['Background'], mix.inputs[1])
    nt.links.new(preto.outputs['Background'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], nt.nodes['World Output'].inputs['Surface'])

    def softbox(nome, loc, tam, energia, cor=(1, 1, 1)):
        l = bpy.data.lights.new(nome, 'AREA')
        l.shape = 'RECTANGLE'
        l.size, l.size_y = tam
        l.energy = energia
        l.color = cor
        ob = bpy.data.objects.new(nome, l)
        cena.collection.objects.link(ob)
        ob.location = loc
        direcao = -Vector(loc).normalized()
        ob.rotation_euler = direcao.to_track_quat('-Z', 'Y').to_euler()
        return ob

    softbox('chave', (-0.55, -0.7, 0.55), (0.7, 0.45), 16)
    # cartão de luz em degradê: só aparece no reflexo do vidro, nunca para a câmera. É o brilho de foto de produto.
    me = bpy.data.meshes.new('cartao')
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    bm.to_mesh(me); bm.free()
    if not me.uv_layers:
        me.uv_layers.new()
    for loop in me.loops:
        co = me.vertices[loop.vertex_index].co
        me.uv_layers.active.data[loop.index].uv = (co.x + 0.5, co.y + 0.5)
    cm = bpy.data.materials.new('cartao'); cm.use_nodes = True
    cn = cm.node_tree; cn.nodes.remove(cn.nodes['Principled BSDF'])
    uv = cn.nodes.new('ShaderNodeTexCoord'); sep = cn.nodes.new('ShaderNodeSeparateXYZ')
    cn.links.new(uv.outputs['UV'], sep.inputs['Vector'])
    pot = cn.nodes.new('ShaderNodeMath'); pot.operation = 'POWER'; pot.inputs[1].default_value = 2.2
    cn.links.new(sep.outputs['Y'], pot.inputs[0])
    em = cn.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.92, 0.95, 1.0, 1)
    k = cn.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 3.6
    cn.links.new(pot.outputs[0], k.inputs[0]); cn.links.new(k.outputs[0], em.inputs['Strength'])
    cn.links.new(em.outputs['Emission'], cn.nodes['Material Output'].inputs['Surface'])
    me.materials.append(cm)
    cartao = bpy.data.objects.new('cartao', me)
    cena.collection.objects.link(cartao)
    cartao.scale = (0.45, 1.1, 1)
    cartao.location = (-0.6, -0.12, 0.05)
    cartao.rotation_euler = (-Vector(cartao.location)).normalized().to_track_quat('Z', 'Y').to_euler()
    cartao.visible_camera = False
    cartao.visible_diffuse = False
    cartao.visible_shadow = False
    softbox('tira_esq', (-0.6, 0.35, 0.05), (0.035, 1.2), 22)
    softbox('tira_dir', (0.6, 0.3, 0.1), (0.035, 1.2), 18, (0.85, 0.9, 1.0))
    softbox('topo', (0.0, -0.1, 0.8), (0.9, 0.2), 10)
    return nt.nodes['giro']


def configurar(amostras, res):
    cena = bpy.context.scene
    cena.render.engine = 'CYCLES'
    cy = cena.cycles
    cy.device = 'CPU'
    cy.samples = amostras
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.015
    cy.use_denoising = True
    cy.denoiser = 'OPENIMAGEDENOISE'
    cy.max_bounces = 10
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 4
    cy.transmission_bounces = 8
    cy.transparent_max_bounces = 16
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.blur_glossy = 0.6
    cena.render.use_persistent_data = True
    cena.render.resolution_x = res
    cena.render.resolution_y = res
    cena.render.resolution_percentage = 100
    cena.render.film_transparent = False
    cena.render.image_settings.file_format = 'PNG'
    cena.render.image_settings.color_depth = '8'
    vs = cena.view_settings
    vs.view_transform = 'AgX'
    vs.exposure = -0.35
    for nome in ('AgX - Medium High Contrast', 'Medium High Contrast'):
        try:
            vs.look = nome
            break
        except TypeError:
            continue
    cam = bpy.data.cameras.new('camera')
    cam.lens = 85
    cam.sensor_width = 36
    cam.clip_start = 0.005
    cam.dof.use_dof = True
    ob = bpy.data.objects.new('camera', cam)
    cena.collection.objects.link(ob)
    cena.camera = ob
    return ob


# ---------- roteiro ----------

def suave(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


# quadro: estado. Campos ausentes herdam do anterior. Ângulos em graus.
ROTEIRO = [
    (0, dict(yaw=-40, pitch=9, roll=-5, tela=0, dano=0, reparo=0, faixa=0, explode=0, isolar=0, termo=0, dist=0.5, alvo='centro', fstop=5.6, giro=0)),
    (24, dict(yaw=-30, pitch=7, roll=-4, giro=0.25)),
    (32, dict(dano=0)),
    (38, dict(dano=1)),
    (48, dict(yaw=-10, pitch=2, roll=0, tela=1, dist=0.44)),
    (54, dict(reparo=0, faixa=1)),
    (86, dict(reparo=1.02, faixa=1, yaw=-6)),
    (92, dict(faixa=0)),
    (100, dict(yaw=-4)),
    # cada movimento grande ganha quadros suficientes para ficar abaixo de ~4° por quadro: é isso que tira o efeito pisca-pisca
    (136, dict(yaw=52, pitch=16, roll=-12, explode=1, dist=0.56, giro=0.9)),
    (152, dict(yaw=58, pitch=18)),
    (180, dict(yaw=22, pitch=12, roll=-5, isolar=1, alvo='placa', dist=0.22, fstop=4.0)),
    (196, dict(termo=1.15)),
    (208, dict(yaw=18)),
    (216, dict(termo=0)),
    (240, dict(isolar=0, alvo='centro', dist=0.56, fstop=5.6, yaw=52, pitch=16, roll=-12)),
    (264, dict(explode=0, dist=0.47, yaw=40, pitch=8, roll=-4, giro=1.3)),
    (312, dict(yaw=205, pitch=6, roll=3, tela=0, giro=1.6)),
    (336, dict(yaw=212, pitch=10, alvo='plato', dist=0.15, fstop=2.2)),
    (348, dict(yaw=216)),
    (372, dict(yaw=262, pitch=8, alvo='centro', dist=0.47, fstop=5.6)),
    (408, dict(yaw=325, pitch=6, roll=-3, tela=1, giro=2.2)),
]
TOTAL = ROTEIRO[-1][0] + 1


def estado(q):
    atual = dict(ROTEIRO[0][1])
    linha = []
    for quadro, mud in ROTEIRO:
        anterior = dict(atual)
        atual.update(mud)
        linha.append((quadro, anterior, dict(atual)))
    resultado = dict(ROTEIRO[0][1])
    ultimo_q = 0
    for quadro, antes, depois in linha:
        if q >= quadro:
            resultado = depois
            ultimo_q = quadro
            continue
        k = suave((q - ultimo_q) / max(1, quadro - ultimo_q))
        out = {}
        for chave, v1 in depois.items():
            v0 = resultado.get(chave, v1)
            out[chave] = v0 + (v1 - v0) * k if isinstance(v1, (int, float)) else v1
            if chave == 'alvo':
                out['alvo_k'] = k
                out['alvo_de'] = resultado.get('alvo', v1)
        return out
    return resultado


def aplicar(q, pivo, camadas, tela_mat, calor_mat, camera, giro, objs_placa):
    e = estado(q)
    # yaw gira no eixo vertical, pitch inclina para a câmera, roll gira no eixo da lente
    pivo.rotation_euler = Euler((math.radians(e['pitch']), 0, math.radians(e['yaw'])), 'XYZ')
    pivo.rotation_euler.rotate(Euler((0, math.radians(e['roll']), 0)))
    nomes = list(camadas)
    for i, nome in enumerate(nomes):
        c = camadas[nome]
        atraso = i / (len(nomes) - 1) * 0.3
        k = suave((e['explode'] - atraso) / 0.7)
        c['obj'].location = (0, c['y'] + c['dy'] * k, 0.004 * math.sin(i * 1.7) * k)
        alfa = 1.0 if nome == 'placa' else 1.0 - e['isolar']
        for ob in c['obj'].children_recursive:
            if ob.type == 'MESH':
                ob.color = (1, 1, 1, alfa)
                ob.hide_render = alfa < 0.01
    nt = tela_mat.node_tree
    nt.nodes['ligada'].outputs[0].default_value = 3.2 * e['tela']
    nt.nodes['dano'].outputs[0].default_value = e['dano']
    nt.nodes['faixa'].outputs[0].default_value = 40 * e['faixa'] * (1 if 0.001 < e['reparo'] < 1.0 else 0)
    rp = nt.nodes['reparo']
    rp.inputs['From Min'].default_value = e['reparo'] - 0.012
    rp.inputs['From Max'].default_value = e['reparo']
    nt.nodes['linha'].inputs[1].default_value = e['reparo']
    tm = calor_mat.node_tree.nodes['termo']
    tm.inputs['From Min'].default_value = e['termo'] - 0.12
    tm.inputs['From Max'].default_value = e['termo']
    objs_placa['calor'].hide_render = e['termo'] < 0.001
    giro.inputs['Rotation'].default_value = (0, 0, e['giro'])

    bpy.context.view_layer.update()
    pontos = {
        'centro': pivo.matrix_world.translation.copy(),
        'placa': objs_placa['pcb'].matrix_world @ Vector((0, -0.001, 0)),
        'plato': objs_placa['plato'].matrix_world @ Vector((0, 0.002, 0)),
    }
    alvo = pontos[e['alvo']]
    if e.get('alvo_k') is not None and e.get('alvo_de') != e['alvo']:
        alvo = pontos[e['alvo_de']].lerp(alvo, e['alvo_k'])
    direcao = Vector((0, 1, -0.07)).normalized()
    camera.location = alvo - direcao * e['dist']
    camera.rotation_euler = direcao.to_track_quat('-Z', 'Y').to_euler()
    camera.data.dof.focus_distance = e['dist']
    camera.data.dof.aperture_fstop = e['fstop']


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument('--saida', required=True)
    ap.add_argument('--quadros', default='')
    ap.add_argument('--amostras', type=int, default=64)
    ap.add_argument('--res', type=int, default=1080)
    ap.add_argument('--hdri', default=os.path.join(AQUI, 'hdri', 'studio_small_09_2k.hdr'))
    ap.add_argument('--passo', type=int, default=1)
    ap.add_argument('--ancoras', default='', help='só projeta os pontos dos callouts e grava JSON, sem renderizar')
    a = ap.parse_args(argv)
    os.makedirs(a.saida, exist_ok=True)
    pivo, camadas, tela_mat, calor_mat = montar()
    giro = estudio(a.hdri)
    camera = configurar(a.amostras, a.res)
    objs = {n: bpy.data.objects[n] for n in ('pcb', 'plato', 'calor')}
    lista = [int(x) for x in a.quadros.split(',')] if a.quadros else list(range(0, TOTAL, a.passo))
    if a.ancoras:
        from bpy_extras.object_utils import world_to_camera_view
        import json
        cena = bpy.context.scene
        pontos = {
            'tela': ('tela', (W / 2 - 0.008, -0.0004, 0.03)),
            'bateria': ('bateria', (0.02, -0.002, -0.02)),
            'placa': ('placa', (0.02, -0.0015, 0.055)),
            'cameras': ('cameras', (PLATO.x, -0.002, PLATO.z + 0.006)),
            'bobina': ('traseira', (-0.012, -0.0004, -0.012)),
            'curto': ('placa', (-PLACA['w'] / 2 + 0.715 * PLACA['w'], -0.0012, PLACA['z'] + PLACA['h'] / 2 - 0.63 * PLACA['h'])),
        }
        saida = {}
        for q in lista:
            aplicar(q, pivo, camadas, tela_mat, calor_mat, camera, giro, objs)
            quadro = {}
            for nome, (cam_, local) in pontos.items():
                mundo = camadas[cam_]['obj'].matrix_world @ Vector(local)
                v = world_to_camera_view(cena, camera, mundo)
                quadro[nome] = [round(v.x, 4), round(1 - v.y, 4)]
            # tela viva: cantos do display, quanto ela está visível/ligada e o desfoque de foco naquele ponto
            tela_obj = camadas['tela']['obj']
            mw = tela_obj.matrix_world
            tw, th = W - 2 * RB - 2 * 0.0018, H - 2 * RB - 2 * 0.0018
            cantos = [(-tw / 2, th / 2), (tw / 2, th / 2), (tw / 2, -th / 2), (-tw / 2, -th / 2)]
            quadro['q4'] = [[round(c, 4) for c in (lambda v: (v.x, 1 - v.y))(world_to_camera_view(cena, camera, mw @ Vector((x, -0.00033, z))))] for x, z in cantos]
            centro = mw @ Vector((0, -0.00033, 0))
            normal = (mw.to_3x3() @ Vector((0, -1, 0))).normalized()
            frente = normal.dot((camera.location - centro).normalized())
            e = estado(q)
            vis = max(0.0, min(1.0, (frente - 0.05) / 0.2))
            quadro['tv'] = round(e['tela'] * (1 - e['isolar']) * vis, 3)
            olhar = camera.matrix_world.to_3x3() @ Vector((0, 0, -1))
            d = max(0.01, (centro - camera.location).dot(olhar))
            f = camera.data.lens / 1000
            foco = camera.data.dof.focus_distance
            coc = (f * f / (camera.data.dof.aperture_fstop * max(1e-4, foco - f))) * abs(d - foco) / d
            quadro['tb'] = round(coc / (camera.data.sensor_width / 1000), 4)
            saida[q] = quadro
        with open(a.ancoras, 'w') as f:
            json.dump(saida, f, separators=(',', ':'))
        print('ANCORAS OK')
        return
    for q in lista:
        destino = os.path.join(a.saida, f'q{q:03d}.png')
        if os.path.exists(destino):
            continue
        aplicar(q, pivo, camadas, tela_mat, calor_mat, camera, giro, objs)
        bpy.context.scene.render.filepath = destino
        bpy.ops.render.render(write_still=True)
        print(f'QUADRO {q} OK', flush=True)


if __name__ == '__main__':
    main()
