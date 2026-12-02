pub fn get_index(
    app_version: String,
    default_channel: String,
) -> String {
    let html = std::fs::read_to_string("./static/index.html")
        .expect("index.html not found !")
        .replace(
            "__DEFAULT_CHANNEL__",
            &html_escape::encode_double_quoted_attribute(&default_channel),
        )
        .replace("__INARI_VERSION__", &app_version);

    html
}
