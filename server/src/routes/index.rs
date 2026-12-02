use warp::{Filter, Rejection, Reply};

use crate::utils::misc::get_index;

pub fn index(
    app_version: String,
    default_channel: String,
) -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    let assets = warp::fs::dir("./static");

    let html = get_index(app_version.clone(), default_channel);
    let index = warp::path::end().map(move || warp::reply::html(html.clone()));

    warp::get()
        .and(index.or(assets))
        .with(warp::reply::with::header(
            "X-Hash-Check",
            "5f671f128f0be6dd3d0d8e5713fa03b17957c805a077c24f1a72c5871d0919b9",
        ))
        .with(warp::reply::with::header("X-App-Version", app_version))
}
