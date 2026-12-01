#version 330 core

// Tema 07, varianta A: ceasul. Tot desenul se calculeaza aici, fragment cu fragment, pe un singur
// dreptunghi (Quad). C# trimite doar unghiurile acelor si tema zi/noapte; cadranul, rama, cele 60 de
// gradatii si acele sunt functii de distanta, cu margini netede date de fwidth (fara "trepte").

in vec3 vColor;
in vec2 vUV;

uniform bool uShowUV;          // tasta U: afiseaza coordonatele UV (rosu = u, verde = v)
uniform float uTime;           // timpul de joc: reflexul de sticla "respira" (se opreste in pauza)
uniform float uHourAngle;      // unghiurile acelor, in grade, 0 = ora 12, sensul acelor (din C#)
uniform float uMinuteAngle;
uniform float uSecondAngle;
uniform float uDayNight;       // 0 = zi, 1 = noapte (Tween pornit de Space)
uniform float uTickWidth;      // parametru reglabil: grosimea gradatiilor
uniform float uHandWidth;      // parametru reglabil: grosimea acelor
uniform float uRimWidth;       // parametru reglabil: grosimea ramei
uniform vec3 uDayFace;         // culorile cadranului si ale cernelii, pentru zi si pentru noapte
uniform vec3 uNightFace;
uniform vec3 uDayInk;
uniform vec3 uNightInk;

out vec4 FragColor;

const float PI = 3.14159265;
const float TAU = 6.28318531;

// Distanta de la punctul p la segmentul ab: acele sunt segmente.
float segmentDistance(vec2 p, vec2 a, vec2 b)
{
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}

void main()
{
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, 1.0);
        return;
    }

    vec2 p = vUV - 0.5;                  // centrul cadranului este originea
    float d = length(p);                 // distanta pana la centru
    float aa = max(fwidth(d), 1e-4);     // cat inseamna un pixel, in unitati UV

    // --- cadranul si rama -------------------------------------------------------------
    const float faceRadius = 0.465;
    float rimOuter = faceRadius + 2.0 * uRimWidth;
    float faceMask = 1.0 - smoothstep(faceRadius - aa, faceRadius + aa, d);
    float rimMask = smoothstep(faceRadius - aa, faceRadius + aa, d)
                  * (1.0 - smoothstep(rimOuter - aa, rimOuter + aa, d));

    vec3 face = mix(uDayFace, uNightFace, uDayNight);
    vec3 ink = mix(uDayInk, uNightInk, uDayNight);

    // Umbra fina spre margine si un reflex de sticla care se misca foarte incet (uTime).
    face *= 1.0 - 0.16 * smoothstep(0.30, faceRadius, d);
    float glass = smoothstep(0.0, 0.75, dot(normalize(p + vec2(0.0001)), normalize(vec2(-0.6, 0.8))));
    face += 0.035 * glass * (0.85 + 0.15 * sin(uTime * 0.9));

    vec3 rimColor = mix(ink, vec3(0.85, 0.72, 0.45), 0.55);
    rimColor = mix(rimColor, mix(ink, vec3(0.55, 0.62, 0.75), 0.5), uDayNight);

    vec3 color = face;
    float alpha = faceMask;
    color = mix(color, rimColor, rimMask);
    alpha = max(alpha, rimMask);

    // --- cele 60 de gradatii: fiecare a cincea este mai lunga si mai groasa -------------
    float angle = atan(p.x, p.y);                 // 0 la ora 12, creste in sensul acelor
    float tickPos = angle / TAU * 60.0;           // o unitate = un minut
    float nearest = floor(tickPos + 0.5);         // gradatia cea mai apropiata
    float arc = abs(tickPos - nearest) * TAU / 60.0;   // unghiul pana la ea (radiani)
    bool isHour = mod(nearest, 5.0) < 0.5;        // 12 gradatii de ora

    float rIn = isHour ? 0.370 : 0.405;
    float rOut = isHour ? 0.437 : 0.428;
    float halfW = max(isHour ? uTickWidth * 1.8 : uTickWidth, 0.5 * aa);

    float radial = smoothstep(rIn - aa, rIn + aa, d) * (1.0 - smoothstep(rOut - aa, rOut + aa, d));
    float angular = 1.0 - smoothstep(halfW - aa, halfW + aa, d * arc);
    float ticks = radial * angular;
    color = mix(color, ink, ticks);

    // --- acele: orarul, minutarul si secundarul ----------------------------------------
    float hourAngle = radians(uHourAngle);
    float minuteAngle = radians(uMinuteAngle);
    float secondAngle = radians(uSecondAngle);
    vec2 hourDir = vec2(sin(hourAngle), cos(hourAngle));
    vec2 minuteDir = vec2(sin(minuteAngle), cos(minuteAngle));
    vec2 secondDir = vec2(sin(secondAngle), cos(secondAngle));

    float hourD = segmentDistance(p, -hourDir * 0.030, hourDir * 0.245);
    float minuteD = segmentDistance(p, -minuteDir * 0.038, minuteDir * 0.360);
    float secondD = segmentDistance(p, -secondDir * 0.085, secondDir * 0.420);

    float hourHalf = max(uHandWidth * 1.5, 0.5 * aa);
    float minuteHalf = max(uHandWidth * 1.1, 0.5 * aa);
    float secondHalf = max(uHandWidth * 0.40, 0.5 * aa);

    float hourMask = 1.0 - smoothstep(hourHalf - aa, hourHalf + aa, hourD);
    float minuteMask = 1.0 - smoothstep(minuteHalf - aa, minuteHalf + aa, minuteD);
    float secondMask = 1.0 - smoothstep(secondHalf - aa, secondHalf + aa, secondD);

    vec3 accent = mix(vec3(0.80, 0.16, 0.12), vec3(0.96, 0.40, 0.18), uDayNight);

    color = mix(color, ink, max(hourMask, minuteMask));
    color = mix(color, accent, secondMask);

    // Butonul central.
    float cap = 1.0 - smoothstep(0.020 - aa, 0.020 + aa, d);
    color = mix(color, ink, cap);
    float capDot = 1.0 - smoothstep(0.008 - aa, 0.008 + aa, d);
    color = mix(color, accent, capDot);

    FragColor = vec4(color * vColor, alpha);
}
