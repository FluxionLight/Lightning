use base64::Engine;
use lightning_lib::pdf::{
    paper::{PaperAppearance, PaperTone},
    PdfState, RenderedPage,
};

fn bitmap(page: RenderedPage) -> image::RgbaImage {
    image::load_from_memory(
        &base64::engine::general_purpose::STANDARD
            .decode(page.image_base64)
            .unwrap(),
    )
    .unwrap()
    .to_rgba8()
}

fn main() {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    std::env::set_current_dir(root).unwrap();
    let pdf = PdfState::default();
    let info = pdf
        .load(
            root.join("../tests/fixtures/content-sample.pdf")
                .to_str()
                .unwrap(),
        )
        .unwrap();
    let render = |page, tone, invert_images, deepen| {
        bitmap(
            pdf.render_with_appearance(
                info.tab_id,
                page,
                0.5,
                PaperAppearance {
                    tone,
                    invert_images,
                    deepen,
                },
            )
            .unwrap(),
        )
    };
    let original = render(0, PaperTone::Normal, false, false);
    let green = render(0, PaperTone::Green, false, false);
    let yellow = render(0, PaperTone::Yellow, false, false);
    let dark = render(0, PaperTone::Dark, true, false);
    let preserved = render(0, PaperTone::Dark, false, false);
    let deeper = render(0, PaperTone::Normal, false, true);
    let out = root.join("../test-results/paper-content");
    std::fs::create_dir_all(&out).unwrap();
    original.save(out.join("normal.png")).unwrap();
    preserved.save(out.join("preserved.png")).unwrap();
    assert_eq!(original.get_pixel(2, 2).0, [255, 255, 255, 255]);
    assert_eq!(green.get_pixel(2, 2).0, [229, 242, 228, 255]);
    assert_eq!(yellow.get_pixel(2, 2).0, [255, 244, 213, 255]);
    assert_eq!(dark.get_pixel(2, 2).0, [0, 0, 0, 255]);
    assert_eq!(preserved.get_pixel(2, 2).0, [0, 0, 0, 255]);
    assert_eq!(green.get_pixel(60, 200), original.get_pixel(60, 200));
    for channel in 0..3 {
        assert!(
            (original.get_pixel(60, 200)[channel] as i16
                - preserved.get_pixel(60, 200)[channel] as i16)
                .abs()
                <= 2,
            "embedded image was changed"
        );
        assert_eq!(
            dark.get_pixel(60, 200)[channel],
            255 - original.get_pixel(60, 200)[channel]
        );
        assert!(deeper.get_pixel(20, 380)[channel] < original.get_pixel(20, 380)[channel]);
    }
    // Black text painted over an embedded image remains bright in night mode.
    let mut bright_text = 0;
    for y in 216..231 {
        for x in 65..130 {
            // Font rasterizers differ in how many fully black pixels small glyphs contain.
            if original.get_pixel(x, y)[0] < 100 && preserved.get_pixel(x, y)[0] > 210 {
                bright_text += 1;
            }
        }
    }
    assert!(bright_text > 20, "text over images must still invert");
    let nested = render(2, PaperTone::Dark, false, false);
    assert_eq!(nested.get_pixel(60, 200), original.get_pixel(60, 200));
    let scanned = render(1, PaperTone::Dark, false, false);
    assert_eq!(scanned.get_pixel(10, 10).0, [220, 50, 20, 255]);
    assert!(pdf.text_layout(info.tab_id, 1).unwrap().is_empty());
    let transparent = render(4, PaperTone::Dark, false, false);
    assert_eq!(
        transparent.get_pixel(60, 200).0,
        [0, 0, 0, 255],
        "image clipping must be retained"
    );
    for (channel, expected) in [110_i16, 25, 10].into_iter().enumerate() {
        assert!(
            (transparent.get_pixel(90, 200)[channel] as i16 - expected).abs() <= 3,
            "image alpha mask must survive night rendering"
        );
    }
    for page in [0, 2, 3] {
        let chars = pdf.text_layout(info.tab_id, page).unwrap();
        assert!(
            chars
                .iter()
                .map(|c| c.text.as_str())
                .collect::<String>()
                .contains("text")
                || page == 2
        );
        assert!(chars
            .iter()
            .all(|c| c.x >= 0.0 && c.y >= 0.0 && c.x + c.width <= 1.01 && c.y + c.height <= 1.01));
    }
    assert_eq!(
        original,
        render(0, PaperTone::Normal, false, false),
        "appearance must not mutate the loaded PDF"
    );
    let out = root.join("../test-results/paper-content");
    std::fs::create_dir_all(&out).unwrap();
    for (name, image) in [
        ("normal", original),
        ("green", green),
        ("yellow", yellow),
        ("dark", dark),
        ("preserved", preserved),
    ] {
        image.save(out.join(format!("{name}.png"))).unwrap();
    }
    println!("PASS: paper colors, neutral white tint, deepening, image preservation, text over image, nested forms, scan exclusion, rotated text coordinates, source immutability");
}
