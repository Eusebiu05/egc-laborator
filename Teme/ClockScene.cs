// Varianta A: ceasul — cadranul, gradațiile și acele sunt desenate integral în clock.frag.
using OpenTK.Mathematics;
using OpenTK.Windowing.GraphicsLibraryFramework;

namespace Egc;

/// <summary>
/// Tema 07, varianta A: un ceas analogic desenat în întregime de fragment shader, pe un singur Quad.
/// C# calculează doar unghiurile acelor din timpul de joc și le trimite ca uniforme; tot restul
/// (cadru, ramă, 60 de gradații, ace, marginile netede) se calculează pixel cu pixel în clock.frag.
/// Space trece lin între tema de zi și cea de noapte, printr-un Tween pe uniforma uDayNight.
/// </summary>
public sealed class ClockScene : Scene
{
    private const string ToggleTheme = "ceas: tema zi / noapte";

    private Material _clock = null!;
    private Tween _theme = null!;        // 0 = zi, 1 = noapte (uniforma uDayNight)
    private bool _night;
    private float _time;                 // timpul de joc scurs de la încărcarea scenei, în secunde

    public override string Name => "ceas";

    public override IEnumerable<string> ActionNames => new[] { ToggleTheme };

    public override string Status
    {
        get
        {
            int total = Math.Max((int)_time, 0);
            int hours = total / 3600 % 12;
            if (hours == 0) hours = 12;
            return $"ceas: {hours:00}:{total / 60 % 60:00}:{total % 60:00} | tema: {(_night ? "noapte" : "zi")}";
        }
    }

    protected override void Load(Input input)
    {
        CameraPosition = new Vector3(0.0f, 0.0f, 5.0f);
        CameraTarget = Vector3.Zero;

        input.Bind(ToggleTheme, Keys.Space);

        Mesh quad = AddMesh(Shapes.Quad(3.2f, 3.2f));

        // Cadranul este transparent în afara cercului (alfa 0), deci se vede fundalul ferestrei.
        _clock = AddMaterial("ceas", "procedural.vert", "clock.frag")
            .Param("uTickWidth", 0.002f, 0.020f, 0.006f)
            .Param("uHandWidth", 0.004f, 0.030f, 0.012f)
            .Param("uRimWidth", 0.002f, 0.015f, 0.008f);
        _clock.Transparent = true;

        // Cele patru culori proprii (vec3): cadran și cerneală, pentru zi și pentru noapte.
        _clock.Uniforms.Set("uDayFace", new Vector3(0.965f, 0.945f, 0.890f));
        _clock.Uniforms.Set("uDayInk", new Vector3(0.130f, 0.145f, 0.190f));
        _clock.Uniforms.Set("uNightFace", new Vector3(0.075f, 0.095f, 0.160f));
        _clock.Uniforms.Set("uNightInk", new Vector3(0.850f, 0.880f, 0.950f));

        // Tween pe uniformă: Space pornește trecerea lină între zi și noapte.
        _theme = Tween.Float(0.0f, 0.0f, 0.9f, Easing.EaseInOut);

        AddObject("cadran", quad, _clock);
    }

    public override void Update(float dt, Input input)
    {
        base.Update(dt, input);

        // Timpul de joc: în pauză dt = 0, deci ceasul se oprește; [ și ] îl încetinesc / accelerează.
        _time += dt;

        if (input.WasPressed(ToggleTheme))
        {
            _night = !_night;
            _theme.GoTo(_night ? 1.0f : 0.0f, 0.9f);
        }
        _theme.Update(dt);

        // Secundarul "sare": la fiecare secundă întreagă avansează cu 6° într-o mișcare scurtă EaseOut,
        // apoi stă pe loc până la secunda următoare.
        float seconds = _time;
        float wholeSeconds = MathF.Floor(seconds);
        float jump = Easing.EaseOut(MathF.Min((seconds - wholeSeconds) / 0.16f, 1.0f));

        float secondAngle = (wholeSeconds + jump) * 6.0f;   // 360° / 60 s
        float minuteAngle = seconds / 10.0f;                // 360° / 60 min = 6° pe minut, continuu
        float hourAngle = seconds / 120.0f;                 // 360° / 12 h = 30° pe oră, continuu

        _clock.Uniforms.Set("uHourAngle", hourAngle);
        _clock.Uniforms.Set("uMinuteAngle", minuteAngle);
        _clock.Uniforms.Set("uSecondAngle", secondAngle);
        _clock.Uniforms.Set("uDayNight", _theme.Scalar);
    }

    public override IEnumerable<string> Describe()
    {
        foreach (string line in base.Describe()) yield return line;
        yield return $"Tema ceasului : {(_night ? "noapte" : "zi")}   uDayNight = {_theme.Scalar:0.###}";
        yield return $"Ace           : oră {_clock.Uniforms.Get<float>("uHourAngle"):0.#}°"
                   + $", minut {_clock.Uniforms.Get<float>("uMinuteAngle"):0.#}°"
                   + $", secundă {_clock.Uniforms.Get<float>("uSecondAngle"):0.#}°";
    }
}
