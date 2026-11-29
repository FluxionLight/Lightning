use image::{DynamicImage, RgbaImage};
use pdfium_render::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Default, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", default)]
pub struct PaperAppearance {
    pub tone: PaperTone,
    pub invert_images: bool,
    pub deepen: bool,
}

#[derive(Clone, Copy, Default, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum PaperTone {
    #[default]
    Normal,
    Green,
    Yellow,
    Dark,
}

pub fn apply(image: &mut RgbaImage, appearance: PaperAppearance) {
    let dark = appearance.tone == PaperTone::Dark;
    let tint = match appearance.tone {
        PaperTone::Green => Some([229.0, 242.0, 228.0]),
        PaperTone::Yellow => Some([255.0, 244.0, 213.0]),
        _ => None,
    };
    let levels: [u8; 256] = std::array::from_fn(|value| {
        let value = if appearance.deepen {
            ((value as f32 / 255.0).powf(1.4) * 255.0).round() as u8
        } else {
            value as u8
        };
        if dark {
            255 - value
        } else {
            value
        }
    });
    for pixel in image.pixels_mut() {
        // Only neutral near-white pixels receive paper tint. Saturated colors stay intact.
        let whiteness =
            ((pixel[0].min(pixel[1]).min(pixel[2]) as f32 - 246.0) / 9.0).clamp(0.0, 1.0);
        for channel in 0..3 {
            let value = levels[pixel[channel] as usize];
            pixel[channel] = if let Some(color) = tint {
                (value as f32 * (1.0 - whiteness) + color[channel] * whiteness).round() as u8
            } else {
                value
            };
        }
    }
}

/// Work only on an ephemeral page copy. PDFium retains object order, masks and clipping.
pub fn preserve_images(
    page: &PdfPage,
    document: &PdfDocument,
    appearance: PaperAppearance,
) -> Result<(), String> {
    let mut pixels = 0_u64;
    for object in page.objects().iter() {
        pixels = pixels.saturating_add(image_pixels(&object, 0)?);
    }
    let image_scale = (16_000_000.0 / pixels.max(1) as f64).sqrt().min(1.0);
    for mut object in page.objects().iter() {
        compensate_object(&mut object, document, appearance, 0, image_scale)?;
    }
    Ok(())
}

fn image_pixels(object: &PdfPageObject, depth: usize) -> Result<u64, String> {
    if depth > 32 {
        return Err("PDF 图片嵌套过深，无法保留图片原色".into());
    }
    if let Some(image) = object.as_image_object() {
        let width = image.width().map_err(|e| e.to_string())?.max(1) as u64;
        let height = image.height().map_err(|e| e.to_string())?.max(1) as u64;
        return Ok(width.saturating_mul(height));
    }
    let mut pixels = 0_u64;
    if let Some(form) = object.as_x_object_form_object() {
        for child in form.iter() {
            pixels = pixels.saturating_add(image_pixels(&child, depth + 1)?);
        }
    }
    Ok(pixels)
}

fn compensate_object(
    object: &mut PdfPageObject,
    document: &PdfDocument,
    appearance: PaperAppearance,
    depth: usize,
    image_scale: f64,
) -> Result<(), String> {
    if depth > 32 {
        return Err("PDF 图片嵌套过深，无法保留图片原色".into());
    }
    if let Some(image) = object.as_image_object_mut() {
        // Bound image processing for large scans without preventing the page from opening.
        let width = (image.width().map_err(|e| e.to_string())? as f64 * image_scale)
            .floor()
            .max(1.0) as i32;
        let height = (image.height().map_err(|e| e.to_string())? as f64 * image_scale)
            .floor()
            .max(1.0) as i32;
        let matrix = image.matrix().map_err(|e| e.to_string())?;
        image
            .reset_matrix_to_identity()
            .map_err(|e| e.to_string())?;
        let decoded = image.get_processed_image_with_size(document, width, height);
        image.reset_matrix(matrix).map_err(|e| e.to_string())?;
        let mut decoded = decoded.map_err(|e| e.to_string())?.to_rgba8();
        let inverse: [u8; 256] = std::array::from_fn(|value| {
            let value = 1.0 - value as f32 / 255.0;
            let value = if appearance.deepen {
                value.powf(1.0 / 1.4)
            } else {
                value
            };
            (value * 255.0).round() as u8
        });
        for pixel in decoded.pixels_mut() {
            for channel in 0..3 {
                pixel[channel] = inverse[pixel[channel] as usize];
            }
        }
        image
            .set_image(&DynamicImage::ImageRgba8(decoded))
            .map_err(|e| e.to_string())?;
    } else if let Some(form) = object.as_x_object_form_object() {
        for mut child in form.iter() {
            compensate_object(&mut child, document, appearance, depth + 1, image_scale)?;
        }
    }
    Ok(())
}
