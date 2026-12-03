"""Genera los íconos de Logitrak a partir de un dibujo vectorial de Boxy.

Boxy es la caja isométrica con la cinta amarilla y la cara. Se dibuja a 4096
px y se reduce para que los bordes queden suaves. Correr desde frontend/:

    python scripts/generar-iconos.py

Escribe en assets/: icon.png (1024, fondo oscuro, iOS y general), las tres
capas del ícono adaptativo de Android, favicon.png (48) y, en
assets/tienda/, el ícono de 512 y el gráfico de funciones (1024 x 500)
para la ficha de Google Play.
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

FONDO = (29, 35, 33, 255)  # DISENO.fondo, #1D2321
AMARILLO = (255, 222, 0, 255)  # DISENO.amarillo
TINTA = (21, 21, 21, 255)
CARA_ARRIBA = (255, 255, 255, 255)
CARA_IZQ = (241, 241, 246, 255)
CARA_DER = (214, 214, 226, 255)
BASE = 4096


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def dibujar_boxy(lado, escala, color=None):
    """Boxy centrado en un lienzo transparente de `lado` px; `escala` es el
    alto de la caja respecto del lienzo. Con `color`, solo la silueta."""
    img = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = lado * escala / 2  # mitad del alto total de la caja
    cx, cy = lado / 2, lado / 2
    k = math.sqrt(3) / 2
    arriba = (cx, cy - s)
    der = (cx + k * s, cy - s / 2)
    centro = (cx, cy)
    izq = (cx - k * s, cy - s / 2)
    abajo = (cx, cy + s)
    abajo_izq = (cx - k * s, cy + s / 2)
    abajo_der = (cx + k * s, cy + s / 2)
    trazo = max(2, int(lado * 0.022))

    caras = [
        ([arriba, der, centro, izq], CARA_ARRIBA),
        ([izq, centro, abajo, abajo_izq], CARA_IZQ),
        ([centro, der, abajo_der, abajo], CARA_DER),
    ]
    for puntos, relleno in caras:
        d.polygon(puntos, fill=relleno)

    # Cinta: cruza la tapa del borde izquierdo-abajo al derecho-arriba y baja
    # un poco por la cara de adelante, como en el dibujo original.
    def tapa(u, v):  # u hacia `der`, v hacia `izq`, desde `centro`
        p = lerp(centro, der, u)
        return (p[0] + (izq[0] - centro[0]) * v, p[1] + (izq[1] - centro[1]) * v)

    a, b = 0.40, 0.60
    d.polygon([tapa(0, a), tapa(1, a), tapa(1, b), tapa(0, b)], fill=AMARILLO)

    def frente(u, w):  # u de `izq` a `centro`, w hacia abajo (0..1 del alto)
        p = lerp(izq, centro, u)
        return (p[0], p[1] + s * w)

    d.polygon([frente(1 - b, 0), frente(1 - a, 0), frente(1 - a, 0.28), frente(1 - b, 0.28)], fill=AMARILLO)

    # Bordes
    for puntos, _ in caras:
        d.line(puntos + [puntos[0]], fill=TINTA, width=trazo, joint="curve")

    # Cara: ojos y sonrisa sobre la cara de adelante, sin perspectiva, como
    # en el dibujo original de Boxy.
    fx, fy = frente(0.5, 0.5)
    r = s * 0.075
    for dx in (-0.2, 0.2):
        ox, oy = fx + dx * k * s * 1.1, fy - s * 0.04
        d.ellipse([ox - r, oy - r, ox + r, oy + r], fill=TINTA)
    ancho, hondo = k * s * 0.24, s * 0.10
    sonrisa = [
        (fx + ancho * (2 * t - 1), fy + s * 0.13 + hondo * math.sin(math.pi * t))
        for t in [i / 24 for i in range(25)]
    ]
    d.line(sonrisa, fill=TINTA, width=int(trazo * 0.9), joint="curve")
    if color:
        # Versión monocromática (Android 13+): las caras en `color` y los
        # bordes, la cinta y la cara como huecos, para que se reconozca.
        mono = Image.new("RGBA", img.size, (0, 0, 0, 0))
        px, pm = img.load(), mono.load()
        for y in range(img.size[1]):
            for x in range(img.size[0]):
                r_, g_, b_, a_ = px[x, y]
                if a_ and min(r_, g_, b_) > 150:
                    pm[x, y] = color
        return mono
    return img


def reducir(img, lado):
    return img.resize((lado, lado), Image.LANCZOS)


def con_fondo(img, redondeo=0.0):
    fondo = Image.new("RGBA", img.size, (0, 0, 0, 0))
    m = ImageDraw.Draw(fondo)
    radio = int(img.size[0] * redondeo)
    m.rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], radius=radio, fill=FONDO)
    fondo.alpha_composite(img)
    return fondo


def main():
    os.makedirs("assets/tienda", exist_ok=True)
    boxy = dibujar_boxy(BASE, 0.62)
    general = con_fondo(boxy).convert("RGB")
    reducir(general, 1024).save("assets/icon.png")
    reducir(general, 512).save("assets/tienda/icono-512.png")

    # Android adaptativo: el sistema recorta un círculo o un cuadrado
    # redondeado; Boxy queda dentro de la zona segura (66 % del centro).
    reducir(dibujar_boxy(BASE, 0.50), 512).save("assets/android-icon-foreground.png")
    Image.new("RGBA", (512, 512), FONDO).save("assets/android-icon-background.png")
    reducir(dibujar_boxy(1024, 0.50, color=(255, 255, 255, 255)), 512).save("assets/android-icon-monochrome.png")

    reducir(con_fondo(dibujar_boxy(BASE, 0.70), redondeo=0.22), 48).save("assets/favicon.png")

    # Gráfico de funciones de la ficha de Google Play (1024 x 500).
    grafico = Image.new("RGBA", (1024, 500), FONDO)
    grafico.alpha_composite(reducir(dibujar_boxy(BASE, 0.78), 380), (60, 60))
    g = ImageDraw.Draw(grafico)
    negrita = ImageFont.truetype("assets/fonts/Poppins-Bold.ttf", 92)
    texto = ImageFont.truetype("assets/fonts/Poppins-Regular.ttf", 32)
    g.text((470, 150), "logitrak", font=negrita, fill=(255, 255, 255, 255))
    ancho = g.textlength("logitrak", font=negrita)
    g.text((470 + ancho, 150), ".", font=negrita, fill=AMARILLO)
    g.text((474, 280), "Envíos sin demoras.", font=texto, fill=(179, 190, 182, 255))
    g.text((474, 325), "Cotizá, pagá y seguí tu envío.", font=texto, fill=(179, 190, 182, 255))
    grafico.convert("RGB").save("assets/tienda/grafico-funciones.png")
    print("listo")


if __name__ == "__main__":
    main()
