use warp::{Filter, reject::Rejection, reply::{Reply}};

use crate::utils::misc::get_index;

pub fn route(
    app_version: String,
    default_channel: String,
) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
    let index = get_index(app_version, default_channel);
    warp::get().map(move || {
        warp::reply::html(index.clone())
    })
}